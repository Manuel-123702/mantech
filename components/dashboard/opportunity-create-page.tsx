'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Loader2, Sparkles, GraduationCap, Plus, X } from 'lucide-react';
import Link from 'next/link';
import { useTaxonomy } from '@/lib/use-taxonomy';
import { APP_CONFIG } from '@/lib/config';

export default function OpportunityCreatePage({ backHref }: { backHref: string }) {
  const router = useRouter();
  const { fields: dbFields, regions: dbRegions, error: taxonomyError } = useTaxonomy();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fallback merged taxonomy
  const availableFields = dbFields.length > 0 ? dbFields : APP_CONFIG.professionalFields.map(f => ({
    id: f.id,
    name: f.name,
    slug: f.slug,
    category: f.category,
    specializations: f.specializations.map((s, idx) => ({ id: `${f.id}_s${idx}`, name: s, slug: s.toLowerCase().replace(/\s+/g, '-') })),
  }));

  const availableRegions = dbRegions.length > 0 ? dbRegions : APP_CONFIG.cameroonRegions.map(r => ({
    id: r.id,
    name: r.name,
    code: r.name.substring(0, 2).toUpperCase(),
    capital: r.capital,
    locations: r.cities.map((c, idx) => ({ id: `${r.id}_c${idx}`, city: c })),
  }));

  // Default deadline: 45 days from today
  const defaultDeadline = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    department: '',
    fieldId: '',
    fieldOther: '',
    specializationId: '',
    specializationOther: '',
    requiredSkills: [] as string[],
    preferredSkills: [] as string[],
    skillInput: '',
    educationLevel: 'Undergraduate / Student',
    regionId: '',
    city: 'Douala',
    location: '',
    workMode: 'HYBRID',
    durationMonths: 3,
    startDate: '',
    endDate: '',
    deadline: defaultDeadline,
    isPaid: false,
    allowanceXAF: 0,
    positions: 2,
    applicationMethod: 'MANTECH',
    applicationUrl: '',
    externalPlatform: '',
    instructions: '',
    contactEmail: '',
  });

  const selectedFieldObj = availableFields.find(
    (f) => f.id === formData.fieldId || f.name === formData.fieldId
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!formData.title.trim()) {
        throw new Error('Please enter an opportunity title');
      }

      if (!formData.regionId && availableRegions.length > 0) {
        formData.regionId = availableRegions[0].id;
      }

      const payload = {
        ...formData,
        fieldId: formData.fieldId === 'other' ? undefined : (formData.fieldId || undefined),
        specializationId: formData.specializationId === 'other' ? undefined : (formData.specializationId || undefined),
        durationMonths: Number(formData.durationMonths) || 3,
        positions: Number(formData.positions) || 1,
        allowanceXAF: formData.isPaid ? Number(formData.allowanceXAF) || 0 : 0,
        city: formData.city.trim() || 'Douala',
        deadline: formData.deadline || defaultDeadline,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
      };

      const response = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create internship opportunity');
      }

      router.push(backHref);
    } catch (err: any) {
      setError(err.message || 'Failed to create internship opportunity');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  const handleSkillAdd = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !formData.requiredSkills.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        requiredSkills: [...prev.requiredSkills, trimmed],
        skillInput: '',
      }));
    }
  };

  const handleSkillRemove = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter((s) => s !== skill),
    }));
  };

  return (
    <div className="container-mantech px-4 py-8 text-white max-w-4xl mx-auto">
      {/* Header with High-Contrast Text */}
      <div className="mb-8">
        <Link href={backHref}>
          <Button
            variant="ghost"
            className="mb-4 text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-700/60 font-semibold text-xs"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Opportunities
          </Button>
        </Link>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 mb-2">
          <GraduationCap className="w-3.5 h-3.5" /> Academic &amp; Professional Internship
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent font-heading tracking-tight">
          Create Internship Opportunity
        </h1>
        <p className="text-slate-300 text-sm mt-1.5 leading-relaxed">
          Post a verified internship placement to recruit students and graduates across Cameroon.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/40 bg-red-950/60 p-4 text-xs font-medium text-red-200 mb-6 backdrop-blur-md">
          {error}
        </div>
      )}

      {/* Form Card in Dark Glassmorphism */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/90 backdrop-blur-xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-500/40 to-transparent" />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <Label htmlFor="title" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
              Internship Title <span className="text-red-400">*</span>
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Frontend Web Development Intern, Financial Audit Trainee"
              required
              className="h-11 bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 text-sm"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
              Description &amp; Learning Objectives <span className="text-red-400">*</span>
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the internship scope, key tasks, learning outcomes, mentor guidance, and requirements..."
              rows={5}
              required
              className="bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 text-sm leading-relaxed"
            />
          </div>

          {/* Department & Duration */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="department" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Department
              </Label>
              <Input
                id="department"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="e.g. IT, Accounting, HR"
                className="h-11 bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="durationMonths" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Duration (Months) <span className="text-red-400">*</span>
              </Label>
              <select
                id="durationMonths"
                value={formData.durationMonths}
                onChange={(e) => setFormData({ ...formData, durationMonths: Number(e.target.value) })}
                className="w-full h-11 rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value={1}>1 Month (Trial / Immersion)</option>
                <option value={2}>2 Months (Summer / Vacation)</option>
                <option value={3}>3 Months (Academic Standard)</option>
                <option value={6}>6 Months (End-of-Studies / PFE)</option>
                <option value={12}>12 Months (Professional Apprenticeship)</option>
              </select>
            </div>

            <div>
              <Label htmlFor="positions" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Open Positions
              </Label>
              <Input
                id="positions"
                type="number"
                min={1}
                max={50}
                value={formData.positions}
                onChange={(e) => setFormData({ ...formData, positions: Number(e.target.value) })}
                className="h-11 bg-slate-800/80 border-slate-700 text-white text-xs focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Connected Professional Field & Specialization */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="fieldId" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Professional Field <span className="text-red-400">*</span>
              </Label>
              <select
                id="fieldId"
                value={formData.fieldId}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    fieldId: e.target.value,
                    specializationId: '',
                    fieldOther: e.target.value === 'other' ? formData.fieldOther : '',
                  });
                }}
                className="w-full h-11 rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="">Select professional field</option>
                {availableFields.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
                <option value="other">Other (Specify below)</option>
              </select>

              {formData.fieldId === 'other' && (
                <div className="mt-2">
                  <Input
                    id="fieldOther"
                    value={formData.fieldOther}
                    onChange={(e) => setFormData({ ...formData, fieldOther: e.target.value })}
                    placeholder="Enter custom professional field"
                    className="h-10 bg-slate-800 border-slate-700 text-white text-xs"
                  />
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="specializationId" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Specialization
              </Label>
              <select
                id="specializationId"
                value={formData.specializationId}
                onChange={(e) => setFormData({ ...formData, specializationId: e.target.value })}
                className="w-full h-11 rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="">Select specialization</option>
                {selectedFieldObj?.specializations?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
                <option value="other">Other (Specify below)</option>
              </select>

              {formData.specializationId === 'other' && (
                <div className="mt-2">
                  <Input
                    id="specializationOther"
                    value={formData.specializationOther}
                    onChange={(e) => setFormData({ ...formData, specializationOther: e.target.value })}
                    placeholder="Enter custom specialization"
                    className="h-10 bg-slate-800 border-slate-700 text-white text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Region & City */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="regionId" className="text-xs font-semibold text-sky-200 uppercase tracking-wide block mb-1.5">
                Region <span className="text-red-400">*</span>
              </Label>
              <select
                id="regionId"
                value={formData.regionId}
                onChange={(e) => setFormData({ ...formData, regionId: e.target.value })}
                className="w-full h-11 rounded-xl bg-slate-950/90 border border-slate-700 px-3.5 text-xs text-emerald-300 font-medium [&_option]:bg-slate-900 [&_option]:text-slate-100 focus:outline-none focus:border-emerald-400"
              >
                <option value="">Select region</option>
                {availableRegions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="city" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                City / Town <span className="text-red-400">*</span>
              </Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="e.g. Douala, Yaoundé, Buea, Bamenda"
                required
                className="h-11 bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 text-xs"
              />
            </div>
          </div>

          {/* Work Mode, Deadline & Allowance */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="workMode" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Work Mode
              </Label>
              <select
                id="workMode"
                value={formData.workMode}
                onChange={(e) => setFormData({ ...formData, workMode: e.target.value as any })}
                className="w-full h-11 rounded-xl bg-slate-800/90 border border-slate-700 px-3.5 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="ONSITE">On-Site (At Office)</option>
                <option value="HYBRID">Hybrid (Flexible)</option>
                <option value="REMOTE">Fully Remote</option>
              </select>
            </div>

            <div>
              <Label htmlFor="deadline" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Application Deadline <span className="text-red-400">*</span>
              </Label>
              <Input
                id="deadline"
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                required
                className="h-11 bg-slate-800/80 border-slate-700 text-white text-xs focus:border-emerald-400"
              />
            </div>

            <div>
              <Label htmlFor="allowanceXAF" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
                Monthly Allowance (XAF)
              </Label>
              <Input
                id="allowanceXAF"
                type="number"
                value={formData.allowanceXAF || ''}
                onChange={(e) => setFormData({ ...formData, allowanceXAF: Number(e.target.value) || 0, isPaid: Number(e.target.value) > 0 })}
                placeholder="e.g. 50000 (0 if unpaid)"
                className="h-11 bg-slate-800/80 border-slate-700 text-white text-xs focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <Label className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1.5">
              Required Skills
            </Label>
            <div className="flex gap-2">
              <Input
                value={formData.skillInput}
                onChange={(e) => setFormData({ ...formData, skillInput: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSkillAdd(formData.skillInput);
                  }
                }}
                placeholder="Type a skill and press Enter or click Add (e.g. Python, Excel, Teamwork)"
                className="h-11 bg-slate-800/80 border-slate-700 text-white text-xs placeholder-slate-500 focus:border-emerald-400"
              />
              <Button
                type="button"
                onClick={() => handleSkillAdd(formData.skillInput)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4"
              >
                <Plus className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>

            {formData.requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {formData.requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-950/80 border border-emerald-500/40 text-emerald-200"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleSkillRemove(skill)}
                      className="text-slate-400 hover:text-red-400 text-xs ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Application Method */}
          <div className="pt-2 border-t border-slate-800 space-y-3">
            <Label className="text-xs font-semibold text-slate-200 uppercase tracking-wide block">
              Application Method
            </Label>
            <div className="grid gap-3 sm:grid-cols-3">
              <div
                onClick={() => setFormData({ ...formData, applicationMethod: 'MANTECH', applicationUrl: '' })}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  formData.applicationMethod === 'MANTECH'
                    ? 'border-emerald-500 bg-emerald-950/40 text-white'
                    : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold">Apply on MANTECH</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">Direct Intern Passport submission with CV</div>
              </div>

              <div
                onClick={() => setFormData({ ...formData, applicationMethod: 'COMPANY_WEBSITE' })}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  formData.applicationMethod === 'COMPANY_WEBSITE'
                    ? 'border-emerald-500 bg-emerald-950/40 text-white'
                    : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold">Company Website</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">Redirect to your institutional portal</div>
              </div>

              <div
                onClick={() => setFormData({ ...formData, applicationMethod: 'EXTERNAL' })}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  formData.applicationMethod === 'EXTERNAL'
                    ? 'border-emerald-500 bg-emerald-950/40 text-white'
                    : 'border-slate-800 bg-slate-800/40 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold">External Platform</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">University hub, LinkedIn or partner portal</div>
              </div>
            </div>

            {formData.applicationMethod !== 'MANTECH' && (
              <div className="mt-3">
                <Label htmlFor="applicationUrl" className="text-xs font-semibold text-slate-200 uppercase tracking-wide block mb-1">
                  Application Link / URL <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="applicationUrl"
                  type="url"
                  value={formData.applicationUrl}
                  onChange={(e) => setFormData({ ...formData, applicationUrl: e.target.value })}
                  placeholder="https://company.cm/internships/apply"
                  required={formData.applicationMethod !== 'MANTECH'}
                  className="h-11 bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-400 text-xs"
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(backHref)}
              disabled={loading}
              className="border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs px-6 shadow-lg shadow-emerald-900/40"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Publishing Internship...
                </>
              ) : (
                'Publish Internship (0 FCFA)'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
