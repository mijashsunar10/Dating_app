"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export type ProfileFields = {
  display_name: string;
  birthdate: string;
  gender: string;
  interested_in: string;
  city: string;
  bio: string;
};

export type ProfileState = { error?: string; saved?: boolean; fields?: ProfileFields } | null;

const genders = ["woman", "man", "nonbinary"];
const interests = ["women", "men", "everyone"];

function ageOn(birthdate: string, today = new Date()) {
  const b = new Date(`${birthdate}T00:00:00`);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session ended. Please log in again." };

  const fields: ProfileFields = {
    display_name: String(formData.get("display_name") ?? "").trim(),
    birthdate: String(formData.get("birthdate") ?? ""),
    gender: String(formData.get("gender") ?? ""),
    interested_in: String(formData.get("interested_in") ?? ""),
    city: String(formData.get("city") ?? "").trim(),
    bio: String(formData.get("bio") ?? "").trim(),
  };

  if (fields.display_name.length < 2 || fields.display_name.length > 40) return { error: "Name must be 2–40 letters.", fields };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.birthdate) || Number.isNaN(ageOn(fields.birthdate))) return { error: "Enter your date of birth.", fields };
  const age = ageOn(fields.birthdate);
  if (age < 18) return { error: "You must be 18 or older to use Amora.", fields };
  if (age > 100) return { error: "Check your date of birth.", fields };
  if (!genders.includes(fields.gender)) return { error: "Choose your gender.", fields };
  if (!interests.includes(fields.interested_in)) return { error: "Choose who you want to meet.", fields };
  if (fields.city.length < 2 || fields.city.length > 60) return { error: "Enter your city.", fields };
  if (fields.bio.length > 500) return { error: "Bio can be at most 500 characters.", fields };

  try {
    await query(
      "update profiles set display_name = $2, birthdate = $3, gender = $4, interested_in = $5, city = $6, bio = $7 where id = $1",
      [user.id, fields.display_name, fields.birthdate, fields.gender, fields.interested_in, fields.city, fields.bio || null],
    );
  } catch {
    return { error: "Couldn't save your profile. Please try again.", fields };
  }
  revalidatePath("/profile");
  return { saved: true, fields };
}
