"use client";

import { useState } from "react";

/**
 * Checkbox «mesa online» + campos de ubicación.
 * Si la mesa es online, se ocultan comunidad / provincia / ciudad.
 */
export function MesaOnlineLocationFields({
  defaultOnline = false,
  region = "",
  province = "",
  city = "",
  labels = {
    region: "Comunidad / región",
    province: "Provincia",
    city: "Ciudad / localidad",
  },
  placeholders = {
    region: "Castilla y León",
    province: "León",
    city: "Robleda",
  },
}: {
  defaultOnline?: boolean;
  region?: string;
  province?: string;
  city?: string;
  labels?: { region: string; province: string; city: string };
  placeholders?: { region: string; province: string; city: string };
}) {
  const [online, setOnline] = useState(defaultOnline);

  return (
    <>
      <label className="field flex items-center gap-2">
        <input
          type="checkbox"
          name="is_online"
          value="1"
          checked={online}
          onChange={(e) => setOnline(e.target.checked)}
        />
        <span>Mesa online (no presencial)</span>
      </label>
      {!online && (
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="field">
            <span>{labels.region}</span>
            <input className="input" name="region" defaultValue={region} placeholder={placeholders.region} />
          </label>
          <label className="field">
            <span>{labels.province}</span>
            <input className="input" name="province" defaultValue={province} placeholder={placeholders.province} />
          </label>
          <label className="field">
            <span>{labels.city}</span>
            <input className="input" name="city" defaultValue={city} placeholder={placeholders.city} />
          </label>
        </div>
      )}
    </>
  );
}
