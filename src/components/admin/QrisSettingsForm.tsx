"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import type { AdminSettings } from "@/lib/types";

export function QrisSettingsForm() {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [merchantName, setMerchantName] = useState("");
  const [nmid, setNmid] = useState("");
  const [instructions, setInstructions] = useState("");
  const [currencyCode, setCurrencyCode] = useState<"IDR" | "USD">("IDR");
  const [newImage, setNewImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/settings", { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Could not load QRIS settings.");
        } else if (json.settings) {
          const s = json.settings as AdminSettings;
          setSettings(s);
          setMerchantName(s.merchant_name || "");
          setNmid(s.nmid || "");
          setInstructions(s.payment_instructions || "");
          setCurrencyCode(s.currency_code === "USD" ? "USD" : "IDR");
          setPreviewUrl(s.qris_image_url || "/qris-default.jpg");
        }
      } catch {
        setError("Network error while loading settings.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleImageChange = (file: File | null) => {
    setError(null);
    if (!file) {
      setNewImage(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("QRIS image must be 5 MB or smaller.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    setNewImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("merchant_name", merchantName.trim());
      fd.append("nmid", nmid.trim());
      fd.append("payment_instructions", instructions.trim());
      fd.append("currency_code", currencyCode);
      if (newImage) fd.append("qris_image", newImage);

      const res = await fetch("/api/admin/settings", { method: "PUT", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not save QRIS settings.");
        return;
      }
      setSettings(json.settings);
      setPreviewUrl(json.settings.qris_image_url || "/qris-default.jpg");
      setNewImage(null);
      setNotice("QRIS settings saved successfully.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-shell-card p-10 flex items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
        <Loader2 className="w-5 h-5 animate-spin text-ink" aria-hidden="true" />
        <span>Loading QRIS settings...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="app-shell-card p-6 sm:p-8 flex flex-col gap-6">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
          QRIS Settings
        </h1>
        <p className="text-sm text-ink-soft mt-1">
          Upload or replace your static QRIS image, update the payee name, and edit payment instructions displayed to payers.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl bg-rejected-soft px-4 py-3 text-sm font-semibold text-rejected flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-2xl bg-paid-soft px-4 py-3 text-sm font-semibold text-paid-deep flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-surface-cream p-5 flex flex-col items-center gap-4">
          <div className="bg-white rounded-2xl p-3 w-full max-w-[280px] aspect-[3/4] flex items-center justify-center overflow-hidden shadow-card">
            <img
              src={previewUrl || settings?.qris_image_url || "/qris-default.jpg"}
              alt="Current static QRIS preview"
              width={420}
              height={560}
              className="w-full h-full object-contain"
            />
          </div>
          <label
            htmlFor="qris-image-upload"
            className="btn-secondary bg-white hover:bg-surface-warm w-full max-w-[280px]"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{newImage ? "Choose Different Image" : "Replace QRIS Image"}</span>
          </label>
          <input
            id="qris-image-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleImageChange(e.target.files?.[0] || null)}
            className="sr-only"
          />
          <p className="text-xs text-ink-soft text-center">
            Accepted: JPG, PNG, WEBP up to 5 MB. Stored in the public qris-assets bucket.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="merchant-name" className="text-sm font-bold text-ink">
              Payee / Merchant Name
            </label>
            <input
              id="merchant-name"
              type="text"
              required
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="Merchant name printed on QRIS"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="qris-nmid" className="text-sm font-bold text-ink">
                NMID (optional)
              </label>
              <input
                id="qris-nmid"
                type="text"
                value={nmid}
                onChange={(e) => setNmid(e.target.value)}
                placeholder="ID1025..."
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="currency-code" className="text-sm font-bold text-ink">
                Currency
              </label>
              <select
                id="currency-code"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value === "USD" ? "USD" : "IDR")}
                className="input-field"
              >
                <option value="IDR">IDR (Indonesian Rupiah)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 flex-1">
            <label htmlFor="payment-instructions" className="text-sm font-bold text-ink">
              Payment Instructions (one step per line)
            </label>
            <textarea
              id="payment-instructions"
              required
              rows={6}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="input-field py-3 min-h-[150px]"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Saving Settings...</span>
              </>
            ) : (
              <span>Save QRIS Settings</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
