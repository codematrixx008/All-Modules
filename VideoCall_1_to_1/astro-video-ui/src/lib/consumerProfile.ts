export type ConsumerProfile = {
  id: number;
  name: string;
};

const PROFILE_KEY = "vcall-consumer-profile";

export function getConsumerProfile(): ConsumerProfile | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as ConsumerProfile) : null;
  } catch {
    return null;
  }
}

export function saveConsumerProfile(name: string) {
  const existing = getConsumerProfile();
  const profile: ConsumerProfile = {
    id: existing?.id ?? Date.now(),
    name
  };

  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}
