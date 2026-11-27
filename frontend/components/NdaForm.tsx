"use client";

import { NdaFormData } from "@/lib/ndaTypes";

interface Props {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700">
        {label}
        {hint && <span className="ml-1 text-xs text-gray-400">({hint})</span>}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";

export default function NdaForm({ data, onChange }: Props) {
  const set = <K extends keyof NdaFormData>(key: K, value: NdaFormData[K]) =>
    onChange({ ...data, [key]: value });

  return (
    <div className="flex flex-col gap-6 px-6 py-6">
      {/* Agreement Details */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          Agreement Details
        </h2>

        <Field label="Purpose" hint="how confidential information may be used">
          <textarea
            rows={3}
            className={`${inputClass} resize-none`}
            value={data.purpose}
            onChange={(e) => set("purpose", e.target.value)}
          />
        </Field>

        <Field label="Effective Date">
          <input
            type="date"
            className={inputClass}
            value={data.effectiveDate}
            onChange={(e) => set("effectiveDate", e.target.value)}
          />
        </Field>

        <Field label="MNDA Term" hint="length of this MNDA">
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                checked={data.mndaTermType === "expires"}
                onChange={() => set("mndaTermType", "expires")}
              />
              Expires after
              <input
                type="number"
                min={1}
                className={`${inputClass} w-16`}
                value={data.mndaTermYears}
                disabled={data.mndaTermType !== "expires"}
                onChange={(e) => set("mndaTermYears", e.target.value)}
              />
              year(s) from Effective Date
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                checked={data.mndaTermType === "continues"}
                onChange={() => set("mndaTermType", "continues")}
              />
              Continues until terminated
            </label>
          </div>
        </Field>

        <Field label="Term of Confidentiality" hint="how long info is protected">
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                checked={data.confidentialityType === "years"}
                onChange={() => set("confidentialityType", "years")}
              />
              <input
                type="number"
                min={1}
                className={`${inputClass} w-16`}
                value={data.confidentialityYears}
                disabled={data.confidentialityType !== "years"}
                onChange={(e) => set("confidentialityYears", e.target.value)}
              />
              year(s) from Effective Date
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                checked={data.confidentialityType === "perpetuity"}
                onChange={() => set("confidentialityType", "perpetuity")}
              />
              In perpetuity
            </label>
          </div>
        </Field>

        <Field label="Governing Law" hint="state">
          <input
            type="text"
            placeholder="e.g. Delaware"
            className={inputClass}
            value={data.governingLaw}
            onChange={(e) => set("governingLaw", e.target.value)}
          />
        </Field>

        <Field label="Jurisdiction" hint="city or county and state">
          <input
            type="text"
            placeholder="e.g. courts located in New Castle, DE"
            className={inputClass}
            value={data.jurisdiction}
            onChange={(e) => set("jurisdiction", e.target.value)}
          />
        </Field>
      </section>

      {/* Party 1 */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          Party 1
        </h2>
        <Field label="Company">
          <input
            type="text"
            className={inputClass}
            value={data.party1Company}
            onChange={(e) => set("party1Company", e.target.value)}
          />
        </Field>
        <Field label="Signatory Name">
          <input
            type="text"
            className={inputClass}
            value={data.party1Name}
            onChange={(e) => set("party1Name", e.target.value)}
          />
        </Field>
        <Field label="Title">
          <input
            type="text"
            className={inputClass}
            value={data.party1Title}
            onChange={(e) => set("party1Title", e.target.value)}
          />
        </Field>
        <Field label="Notice Address" hint="email or postal">
          <input
            type="text"
            className={inputClass}
            value={data.party1Address}
            onChange={(e) => set("party1Address", e.target.value)}
          />
        </Field>
      </section>

      {/* Party 2 */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400">
          Party 2
        </h2>
        <Field label="Company">
          <input
            type="text"
            className={inputClass}
            value={data.party2Company}
            onChange={(e) => set("party2Company", e.target.value)}
          />
        </Field>
        <Field label="Signatory Name">
          <input
            type="text"
            className={inputClass}
            value={data.party2Name}
            onChange={(e) => set("party2Name", e.target.value)}
          />
        </Field>
        <Field label="Title">
          <input
            type="text"
            className={inputClass}
            value={data.party2Title}
            onChange={(e) => set("party2Title", e.target.value)}
          />
        </Field>
        <Field label="Notice Address" hint="email or postal">
          <input
            type="text"
            className={inputClass}
            value={data.party2Address}
            onChange={(e) => set("party2Address", e.target.value)}
          />
        </Field>
      </section>
    </div>
  );
}
