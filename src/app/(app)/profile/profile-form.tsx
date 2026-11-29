"use client";

import { useActionState } from "react";
import { saveProfile, type ProfileFields } from "@/lib/actions/profile";
import { inputClass, labelClass, primaryButtonClass } from "@/components/form-styles";

const genders = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Non-binary" },
];
const interests = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "everyone", label: "Everyone" },
];

export default function ProfileForm({ initial }: { initial: ProfileFields }) {
  const [state, action, pending] = useActionState(saveProfile, null);
  const v = state?.fields ?? initial;

  return (
    <form action={action} className="mt-8 space-y-6 rounded-[2rem] bg-white/85 p-6 shadow-sm ring-1 ring-plum-900/5 backdrop-blur sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          First name
          <input name="display_name" required maxLength={40} defaultValue={v.display_name} className={inputClass} />
        </label>
        <label className={labelClass}>
          Date of birth
          <input name="birthdate" type="date" required defaultValue={v.birthdate} className={inputClass} />
        </label>
      </div>

      <Choice name="gender" legend="I am a" options={genders} value={v.gender} />
      <Choice name="interested_in" legend="I want to meet" options={interests} value={v.interested_in} />

      <label className={labelClass}>
        City
        <input name="city" required maxLength={60} defaultValue={v.city} placeholder="e.g. Kathmandu" className={inputClass} />
      </label>

      <label className={labelClass}>
        About me <span className="font-normal text-plum-500">(optional)</span>
        <textarea
          name="bio"
          rows={4}
          maxLength={500}
          defaultValue={v.bio}
          placeholder="Chiya or coffee? Mountains or beaches? Say a little about yourself."
          className={inputClass}
        />
      </label>

      {state?.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
          {state.error}
        </p>
      )}
      {state?.saved && (
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
          Profile saved ✓
        </p>
      )}

      <button type="submit" disabled={pending} className={`${primaryButtonClass} sm:w-auto sm:px-10`}>
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

function Choice({ name, legend, options, value }: { name: string; legend: string; options: { value: string; label: string }[]; value: string }) {
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="radio" name={name} value={o.value} required defaultChecked={value === o.value} className="peer sr-only" />
            <span className="block rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-plum-800 ring-1 ring-plum-900/10 transition peer-checked:bg-rose-50 peer-checked:text-rose-600 peer-checked:ring-rose-300 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-400">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
