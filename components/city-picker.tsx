"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { repairCities } from "@/lib/repair-cities";

export function CityPicker() {
  const [city, setCity] = useState("");
  const router = useRouter();
  useEffect(() => {
    try {
      const saved = localStorage.getItem("onearbtech-city");
      if (repairCities.some(item => item.slug === saved)) setCity(saved ?? "");
    } catch { /* The chooser works without storage. */ }
  }, []);
  return <form className="mt-6 flex flex-wrap items-end gap-2" onSubmit={event => {
    event.preventDefault();
    if (!repairCities.some(item => item.slug === city)) return;
    try { localStorage.setItem("onearbtech-city", city); } catch { /* Optional preference. */ }
    router.push(`/cities/${city}`);
  }}>
    <label className="block text-sm font-bold">Choose your city
      <select className="field mt-1" value={city} onChange={event => setCity(event.target.value)} required>
        <option value="">Select a city</option>
        {repairCities.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>
    </label>
    <button className="button-outline" type="submit">Show shops</button>
  </form>;
}
