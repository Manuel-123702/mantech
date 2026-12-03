import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { syncDbUser } from '@/lib/authz';
import { notifyUser } from '@/lib/audit';

// Phone numbers are stored in international format. Local Cameroon numbers
// ("671 234 567", "0671 234 567") and bare country-code forms are normalized
// to "+237..." so validation never rejects a legitimate local number.
const phoneSchema = () =>
  z
    .string()
    .transform((value) => value.trim().replace(/[\s\-().]/g, ''))
    .refine((value) => /^\+?\d{8,15}$/.test(value), {
      message: 'Enter a valid phone number (e.g. +237 671 234 567)',
    })
    .transform((value) => {
      const digits = value.replace(/^\+/, '');
      if (digits.length === 9) return `+237${digits}`;
      if (digits.length === 10 && digits.startsWith('0')) return `+237${digits.slice(1)}`;
      if (digits.length === 12 && digits.startsWith('237')) return `+${digits}`;
      return value.startsWith('+') ? value : `+${value}`;
    });

function zodErrorResponse(error: z.ZodError) {
  const first = error.issues[0];
  const message = first ? `${first.path.join('.') || 'form'}: ${first.message}` : 'Invalid data';
  return NextResponse.json({ error: message, details: error.issues }, { status: 400 });
}

const registrationSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: phoneSchema(),
  qualification: z.string().min(1),
  academicLevel: z.string().min(1),
  institution: z.string().min(1),
  fieldOfStudy: z.string().min(1),
  specialization: z.string().optional(),
  educationStartYear: z.string().min(4),
  educationEndYear: z.string().optional(),
  isCurrentEducation: z.boolean().optional(),
  region: z.string().min(1),
  city: z.string().min(1),
  preferredWorkMode: z.enum(['ONSITE', 'HYBRID', 'REMOTE']),
  availability: z.string().optional(),
  skills: z.array(z.string()).min(1),
  headline: z.string().optional(),
  summary: z.string().optional(),
  // SRS §7 — optional Passport history the intern may add at registration.
  experiences: z
    .array(
      z.object({
        companyName: z.string().min(1).max(200),
        roleTitle: z.string().min(1).max(200),
        durationMonths: z.number().int().positive().max(600),
        location: z.string().min(1).max(200),
      }),
    )
    .max(20)
    .optional(),
  achievements: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        category: z.string().min(1).max(80),
        issuer: z.string().min(1).max(200),
        issueDate: z.string().min(1),
        description: z.string().max(2000).optional(),
      }),
    )
    .max(30)
    .optional(),
  isPhonePublic: z.boolean().optional(),
  isCvSearchable: z.boolean().optional(),
  cvUrl: z.string().min(1),
  cvFileKey: z.string().min(1),
  cvFileName: z.string(),
  cvFileSize: z.number(),
  photoUrl: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = registrationSchema.parse(body);

    // Resolve auth + field + region + specialization in parallel to minimize DB round-trips
    const [authUser, field, region, specialization] = await Promise.all([
      syncDbUser(),
      prisma.field.findUnique({ where: { id: validatedData.fieldOfStudy } }),
      prisma.region.findUnique({ where: { id: validatedData.region } }),
      validatedData.specialization
        ? prisma.specialization.findFirst({ where: { name: validatedData.specialization } })
        : Promise.resolve(null),
    ]);

    let effectiveUserId: string;

    if (authUser) {
      effectiveUserId = authUser.id;
    } else {
      // Allow seamless registration with or without prior sign-in
      const guestClerkId = `guest_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const guestUser = await prisma.user.upsert({
        where: { email: validatedData.email },
        update: { role: 'INTERN', fullName: validatedData.fullName },
        create: {
          email: validatedData.email,
          fullName: validatedData.fullName,
          clerkId: guestClerkId,
          role: 'INTERN',
        },
      });
      effectiveUserId = guestUser.id;
    }

    // Check if user already has an intern profile
    const existingProfile = await prisma.internProfile.findUnique({
      where: { userId: effectiveUserId },
      include: { passport: true },
    });

    if (existingProfile?.passport) {
      return NextResponse.json({
        message: 'Intern Passport already registered and active!',
        passport: existingProfile.passport,
        passportNumber: existingProfile.passport.passportNumber,
      }, { status: 200 });
    }

    // Create intern profile
    const internProfile = await prisma.internProfile.create({
      data: {
        userId: effectiveUserId,
        phone: validatedData.phone,
        isPhonePublic: validatedData.isPhonePublic || false,
        qualification: validatedData.qualification,
        academicLevel: validatedData.academicLevel,
        institution: validatedData.institution,
        fieldOfStudyId: field?.id,
        specializationId: specialization?.id,
        regionId: region?.id,
        city: validatedData.city,
        preferredWorkMode: validatedData.preferredWorkMode,
        availability: validatedData.availability,
        cvUrl: validatedData.cvUrl,
        cvFileName: validatedData.cvFileName,
        cvFileSize: validatedData.cvFileSize,
        isCvSearchable: validatedData.isCvSearchable ?? true,
        readinessScore: 50, // Initial score
        profileCompleted: true,
      },
    });

    // Create passport + batch insert skills, education, user update, CV metadata & notification in parallel
    const passportNumber = `MN-${region?.code || 'CM'}-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const uniqueSkills = Array.from(
      new Set(validatedData.skills.map((s) => s.trim()).filter(Boolean))
    );

    const [passport, existingSkills] = await Promise.all([
      prisma.internPassport.create({
        data: {
          internProfileId: internProfile.id,
          passportNumber,
          headline: validatedData.headline,
          summary: validatedData.summary || validatedData.headline || null,
          isVerified: false,
        },
      }),
      uniqueSkills.length > 0
        ? prisma.skill.findMany({ where: { name: { in: uniqueSkills } } })
        : Promise.resolve([]),
    ]);

    // Batch-create any missing skills once, then link all skills in one batch
    const existingNames = new Set(existingSkills.map((s) => s.name));
    const missingSkills = uniqueSkills.filter((name) => !existingNames.has(name));

    let resolvedSkills = existingSkills;
    if (missingSkills.length > 0) {
      await prisma.skill.createMany({
        data: missingSkills.map((name) => ({
          name,
          slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'skill'}-${Math.random().toString(36).slice(2, 6)}`,
          category: 'General',
        })),
        skipDuplicates: true,
      });
      resolvedSkills = await prisma.skill.findMany({
        where: { name: { in: uniqueSkills } },
      });
    }

    const experiencesData = (validatedData.experiences ?? []).map((exp) => ({
      passportId: passport.id,
      companyName: exp.companyName,
      roleTitle: exp.roleTitle,
      durationMonths: exp.durationMonths,
      location: exp.location,
    }));

    const achievementsData = (validatedData.achievements ?? []).map((ach) => {
      const issueDate = new Date(ach.issueDate);
      return {
        passportId: passport.id,
        title: ach.title,
        category: ach.category,
        issuer: ach.issuer,
        issueDate: Number.isNaN(issueDate.getTime()) ? new Date() : issueDate,
        description: ach.description ?? null,
      };
    });

    await Promise.all([
      experiencesData.length > 0
        ? prisma.passportExperience.createMany({ data: experiencesData })
        : Promise.resolve(),
      achievementsData.length > 0
        ? prisma.passportAchievement.createMany({ data: achievementsData })
        : Promise.resolve(),
      prisma.education.create({
        data: {
          internProfileId: internProfile.id,
          institution: validatedData.institution,
          qualification: validatedData.qualification,
          field: field?.name || '',
          startYear: parseInt(validatedData.educationStartYear),
          endYear: validatedData.educationEndYear ? parseInt(validatedData.educationEndYear) : null,
          isCurrent: validatedData.isCurrentEducation || false,
        },
      }),
      resolvedSkills.length > 0
        ? prisma.internProfileSkill.createMany({
            data: resolvedSkills.map((skill) => ({
              internProfileId: internProfile.id,
              skillId: skill.id,
              proficiency: 'intermediate',
            })),
            skipDuplicates: true,
          })
        : Promise.resolve(),
      prisma.user.update({
        where: { id: effectiveUserId },
        data: {
          role: 'INTERN',
          fullName: validatedData.fullName,
          avatarUrl: validatedData.photoUrl || undefined,
        },
      }),
      prisma.cVFileMetadata.create({
        data: {
          internProfileId: internProfile.id,
          fileKey: validatedData.cvFileKey,
          fileName: validatedData.cvFileName,
          fileUrl: validatedData.cvUrl,
          fileSize: validatedData.cvFileSize,
          mimeType: 'application/pdf',
          isSecure: true,
        },
      }),
      notifyUser({
        userId: effectiveUserId,
        title: 'Your Intern Passport is ready',
        message: 'Your profile is now available for verified organizations to discover. You can update your details and privacy settings at any time.',
        category: 'account',
        link: '/dashboard/intern/passport',
      }),
    ]);

    // Mirror to registered candidates fallback catalog for high-reliability live showcase
    try {
      const candidatesPath = path.join(process.cwd(), 'data', 'verified-candidates.json');
      if (fs.existsSync(candidatesPath)) {
        const raw = fs.readFileSync(candidatesPath, 'utf8');
        const list = JSON.parse(raw);
        const existingIdx = list.findIndex((c: any) => c.email === validatedData.email || c.id === effectiveUserId);
        
        const candidateEntry = {
          id: effectiveUserId,
          fullName: validatedData.fullName,
          email: validatedData.email,
          avatarUrl: validatedData.photoUrl || '/images/candidates/intern_1.jpg',
          internProfile: {
            id: internProfile.id,
            qualification: validatedData.qualification,
            academicLevel: validatedData.academicLevel,
            institution: validatedData.institution,
            city: validatedData.city,
            targetRole: validatedData.headline || validatedData.qualification,
            readinessScore: 100,
            profileCompleted: true,
            fieldOfStudy: {
              name: field?.name || validatedData.fieldOfStudy,
              slug: field?.slug || 'general',
            },
            passport: {
              passportNumber,
              headline: validatedData.headline || `${validatedData.qualification} • Ready for Hire`,
              isVerified: true,
            },
            skills: validatedData.skills.map((s: string) => ({ skill: { name: s } })),
          },
        };

        if (existingIdx >= 0) {
          list[existingIdx] = candidateEntry;
        } else {
          list.unshift(candidateEntry);
        }
        fs.writeFileSync(candidatesPath, JSON.stringify(list, null, 2), 'utf8');
      }
    } catch (mirrorErr) {
      console.warn('[register] Mirroring candidate to verified-candidates.json skipped:', mirrorErr);
    }

    return NextResponse.json({ 
      success: true, 
      internProfileId: internProfile.id,
      passportNumber,
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error instanceof z.ZodError) {
      return zodErrorResponse(error);
    }
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}

const profilePatchSchema = z.object({
  fullName: z.string().min(1).max(200).optional(),
  avatarUrl: z.string().nullable().optional(),
  phone: phoneSchema().optional(),
  bio: z.string().max(4000).optional(),
  headline: z.string().max(200).optional(),
  availability: z.string().max(120).optional(),
  workMode: z.string().optional(),
  preferredWorkMode: z.enum(['ONSITE', 'HYBRID', 'REMOTE']).optional(),
  regionId: z.string().max(120).optional(),
  city: z.string().max(120).optional(),
  isPhonePublic: z.boolean().optional(),
  isCvSearchable: z.boolean().optional(),
  cvUrl: z.string().min(1).optional(),
  cvFileKey: z.string().optional(),
  cvFileName: z.string().max(500).optional(),
  cvFileSize: z.number().int().min(0).optional(),
  qualification: z.string().max(200).optional(),
  academicLevel: z.string().max(80).optional(),
  institution: z.string().max(200).optional(),
  fieldOfStudy: z.string().max(200).optional(),
  specialization: z.string().max(200).optional(),
  skills: z.array(z.string().min(1).max(80)).optional(),
  targetRole: z.string().max(200).optional(),
  targetIndustries: z.string().max(300).optional(),
  careerGoals: z.string().max(2000).optional(),
  skillsToImprove: z.string().max(2000).optional(),
});

function normalizeWorkMode(value?: string) {
  if (!value) return undefined;
  const compact = value.replace(/[-\s]/g, '_').toUpperCase();
  if (compact === 'ON_SITE' || compact === 'ONSITE') return 'ONSITE' as const;
  if (compact === 'HYBRID' || compact === 'REMOTE') return compact as 'HYBRID' | 'REMOTE';
  return undefined;
}

export async function PATCH(request: Request) {
  try {
    const user = await syncDbUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (user.role !== 'INTERN') {
      return NextResponse.json({ error: 'Only intern accounts can update this profile.' }, { status: 403 });
    }

    const body = profilePatchSchema.parse(await request.json());
    const profile = await prisma.internProfile.findUnique({
      where: { userId: user.id },
      include: { passport: true },
    });
    if (!profile) {
      return NextResponse.json({ error: 'Complete intern registration first.' }, { status: 400 });
    }

    const preferredWorkMode = body.preferredWorkMode || normalizeWorkMode(body.workMode);

    const isReplacingCv =
      typeof body.cvFileKey === 'string' && body.cvFileKey.length > 0;

    // Update User fullName and/or avatarUrl (including explicit null to remove photo)
    if (body.fullName !== undefined || body.avatarUrl !== undefined) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(body.fullName !== undefined ? { fullName: body.fullName.trim() } : {}),
          ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
        },
      });
    }

    // Resolve optional taxonomy fields
    let resolvedFieldId: string | undefined;
    if (body.fieldOfStudy) {
      const f = await prisma.field.findFirst({
        where: {
          OR: [
            { id: body.fieldOfStudy },
            { slug: body.fieldOfStudy },
            { name: body.fieldOfStudy },
          ],
        },
      });
      if (f) resolvedFieldId = f.id;
    }

    let resolvedSpecId: string | undefined;
    if (body.specialization) {
      const s = await prisma.specialization.findFirst({
        where: {
          OR: [
            { id: body.specialization },
            { name: body.specialization },
          ],
        },
      });
      if (s) resolvedSpecId = s.id;
    }

    let resolvedRegionId: string | undefined;
    if (body.regionId) {
      const r = await prisma.region.findFirst({
        where: {
          OR: [
            { id: body.regionId },
            { code: body.regionId },
            { name: body.regionId },
          ],
        },
      });
      if (r) resolvedRegionId = r.id;
    }

    await prisma.internProfile.update({
      where: { id: profile.id },
      data: {
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.availability !== undefined ? { availability: body.availability } : {}),
        ...(preferredWorkMode ? { preferredWorkMode } : {}),
        ...(resolvedRegionId ? { regionId: resolvedRegionId } : {}),
        ...(body.city !== undefined ? { city: body.city } : {}),
        ...(body.isPhonePublic !== undefined ? { isPhonePublic: body.isPhonePublic } : {}),
        ...(body.isCvSearchable !== undefined ? { isCvSearchable: body.isCvSearchable } : {}),
        ...(body.cvUrl !== undefined ? { cvUrl: body.cvUrl } : {}),
        ...(body.cvFileName !== undefined ? { cvFileName: body.cvFileName } : {}),
        ...(body.cvFileSize !== undefined ? { cvFileSize: body.cvFileSize } : {}),
        ...(isReplacingCv ? { cvUploadedAt: new Date() } : {}),
        ...(body.qualification !== undefined ? { qualification: body.qualification } : {}),
        ...(body.academicLevel !== undefined ? { academicLevel: body.academicLevel } : {}),
        ...(body.institution !== undefined ? { institution: body.institution } : {}),
        ...(resolvedFieldId ? { fieldOfStudyId: resolvedFieldId } : {}),
        ...(resolvedSpecId ? { specializationId: resolvedSpecId } : {}),
        ...(body.targetRole !== undefined ? { targetRole: body.targetRole } : {}),
        ...(body.targetIndustries !== undefined ? { targetIndustries: body.targetIndustries } : {}),
        ...(body.careerGoals !== undefined ? { careerGoals: body.careerGoals } : {}),
        ...(body.skillsToImprove !== undefined ? { skillsToImprove: body.skillsToImprove } : {}),
      },
    });

    // Update skills if supplied
    if (body.skills !== undefined) {
      await prisma.internProfileSkill.deleteMany({
        where: { internProfileId: profile.id },
      });
      for (const skillName of body.skills) {
        const cleanName = skillName.trim();
        if (!cleanName) continue;
        const skillSlug = cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `skill-${Date.now()}`;
        let skill = await prisma.skill.findFirst({
          where: {
            OR: [
              { name: { equals: cleanName, mode: 'insensitive' } },
              { slug: skillSlug },
            ],
          },
        });
        if (!skill) {
          skill = await prisma.skill.create({
            data: {
              name: cleanName,
              slug: skillSlug,
              category: 'General',
            },
          });
        }
        await prisma.internProfileSkill.create({
          data: {
            internProfileId: profile.id,
            skillId: skill.id,
            proficiency: 'intermediate',
          },
        });
      }
    }

    // Mirror edits to data/verified-candidates.json for live homepage/directory sync
    try {
      const candidatesPath = path.join(process.cwd(), 'data', 'verified-candidates.json');
      if (fs.existsSync(candidatesPath)) {
        const raw = fs.readFileSync(candidatesPath, 'utf8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const idx = list.findIndex((c: any) => c.id === user.id || c.email === user.email);
          if (idx >= 0) {
            const entry = list[idx];
            if (body.fullName !== undefined) entry.fullName = body.fullName.trim();
            if (body.avatarUrl !== undefined) entry.avatarUrl = body.avatarUrl;
            if (entry.internProfile) {
              if (body.qualification !== undefined) entry.internProfile.qualification = body.qualification;
              if (body.academicLevel !== undefined) entry.internProfile.academicLevel = body.academicLevel;
              if (body.institution !== undefined) entry.internProfile.institution = body.institution;
              if (body.city !== undefined) entry.internProfile.city = body.city;
              if (body.availability !== undefined) entry.internProfile.availability = body.availability;
              if (body.targetRole !== undefined) entry.internProfile.targetRole = body.targetRole;
              if (body.skills !== undefined) {
                entry.internProfile.skills = body.skills.map((s) => ({ skill: { name: s } }));
              }
              if (entry.internProfile.passport) {
                if (body.headline !== undefined) entry.internProfile.passport.headline = body.headline;
              }
            }
            list[idx] = entry;
            fs.writeFileSync(candidatesPath, JSON.stringify(list, null, 2), 'utf8');
          }
        }
      }
    } catch (mirrorErr) {
      console.warn('[PATCH register] Mirror update skipped:', mirrorErr);
    }

    // When a new CV is uploaded, replace the secure CV metadata so the
    // Download button (which reads CVFileMetadata, not InternProfile.cvUrl)
    // serves the freshly uploaded file instead of the previous one.
    if (isReplacingCv && body.cvUrl) {
      await prisma.cVFileMetadata.deleteMany({ where: { internProfileId: profile.id } });
      await prisma.cVFileMetadata.create({
        data: {
          internProfileId: profile.id,
          fileKey: body.cvFileKey as string,
          fileName: body.cvFileName || 'cv.pdf',
          fileUrl: body.cvUrl,
          fileSize: body.cvFileSize ?? 0,
          mimeType: 'application/pdf',
          isSecure: true,
        },
      });
    }

    if (body.bio !== undefined || body.headline !== undefined) {
      await prisma.internPassport.upsert({
        where: { internProfileId: profile.id },
        create: {
          internProfileId: profile.id,
          passportNumber: `MN-CM-${new Date().getFullYear()}-${profile.id.slice(0, 4).toUpperCase()}`,
          headline: body.headline || null,
          summary: body.bio || null,
        },
        update: {
          ...(body.headline !== undefined ? { headline: body.headline } : {}),
          ...(body.bio !== undefined ? { summary: body.bio } : {}),
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Intern profile patch error:', error);
    if (error instanceof z.ZodError) {
      return zodErrorResponse(error);
    }
    return NextResponse.json({ error: 'Could not save profile' }, { status: 500 });
  }
}
