
import { useEffect, useState, type FormEvent } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/settings`;

type Settings = {
  studioName: string;
  studioEmail: string;
  studioPhone: string;
  studioLocation: string;
  currency: string;
  architecturePrice: string;
  interiorPrice: string;
  materialsPrice: string;
  consultationPrice: string;
  consultationDuration: string;
};

const defaults: Settings = {
  studioName: "ONEFORALL",
  studioEmail: "studio@oneforall.design",
  studioPhone: "+254 700 000 000",
  studioLocation: "Nairobi, Kenya",
  currency: "KES",
  architecturePrice: "585000",
  interiorPrice: "415000",
  materialsPrice: "235000",
  consultationPrice: "23500",
  consultationDuration: "90",
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch(API, {
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load settings.");
        }

        setSettings({ ...defaults, ...data.settings });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load settings."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  function updateField(key: keyof Settings, value: string) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(API, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save settings.");
      }

      setSettings({ ...defaults, ...data.settings });
      setSuccess("Studio settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <section className="admin-content">Loading settings...</section>;
  }

  const fields: {
    key: keyof Settings;
    label: string;
    type?: string;
  }[] = [
    { key: "studioName", label: "Studio name" },
    { key: "studioEmail", label: "Studio email", type: "email" },
    { key: "studioPhone", label: "Studio phone" },
    { key: "studioLocation", label: "Studio location" },
    { key: "currency", label: "Currency" },
    { key: "architecturePrice", label: "Architecture price (KSh)", type: "number" },
    { key: "interiorPrice", label: "Interior architecture price (KSh)", type: "number" },
    { key: "materialsPrice", label: "Materials & specification price (KSh)", type: "number" },
    { key: "consultationPrice", label: "Consultation price (KSh)", type: "number" },
    { key: "consultationDuration", label: "Consultation duration (minutes)", type: "number" },
  ];

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ONEFORALL · CONFIGURATION</p>
          <h1>Studio settings</h1>
          <p>Manage studio information and service pricing.</p>
        </div>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {success && <p className="admin-success">{success}</p>}

      <form className="admin-panel admin-settings-form" onSubmit={handleSubmit}>
        {fields.map((field) => (
          <label key={field.key}>
            {field.label}
            <input
              type={field.type || "text"}
              value={settings[field.key]}
              onChange={(event) =>
                updateField(field.key, event.target.value)
              }
              min={field.type === "number" ? 1 : undefined}
              step={field.type === "number" ? 1 : undefined}
              required
            />
          </label>
        ))}

        <button
          className="admin-button"
          type="submit"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save settings"}
        </button>
      </form>
    </section>
  );
}
