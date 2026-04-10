export type ConsumerProfile = {
  id: number;
  name: string;
};

const STORAGE_KEY = "consumer-profile";

export function getConsumerProfile(): ConsumerProfile | null {
  const data = localStorage.getItem(STORAGE_KEY);

  if (!data) {
    return null;
  }

  try {
    return JSON.parse(data) as ConsumerProfile;
  } catch {
    return null;
  }
}

export function saveConsumerProfile(name: string) {
  const profile: ConsumerProfile = {
    id: Date.now(),
    name
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  return profile;
}

export function clearConsumerProfile() {
  localStorage.removeItem(STORAGE_KEY);
}