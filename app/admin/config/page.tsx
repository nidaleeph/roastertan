"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type BusinessConfig = {
  businessName: string;
  openTime: string;
  closeTime: string;
  gcashNumber: string | null;
  maintenanceMode: boolean;
  announcementText: string | null;
  announcementActive: boolean;
};

export default function AdminConfigPage() {
  const [config, setConfig] = useState<BusinessConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((res) => res.json())
      .then((data) => setConfig(data))
      .catch(() => toast.error("Failed to load config"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to save config");
      }
      toast.success("Settings saved!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !config) {
    return (
      <div className="p-8">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-border/50 mb-8" />
        <div className="h-96 w-full max-w-xl animate-pulse rounded-2xl bg-border/50" />
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="font-heading font-bold text-3xl mb-8">Settings</h1>

      <form onSubmit={handleSave} className="flex flex-col gap-6 max-w-xl">
        <Card>
          <h2 className="font-heading font-semibold text-lg mb-4">Business Info</h2>
          <div className="flex flex-col gap-4">
            <Input
              label="Business Name"
              value={config.businessName}
              onChange={(e) => setConfig({ ...config, businessName: e.target.value })}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Open Time"
                type="time"
                value={config.openTime}
                onChange={(e) => setConfig({ ...config, openTime: e.target.value })}
              />
              <Input
                label="Close Time"
                type="time"
                value={config.closeTime}
                onChange={(e) => setConfig({ ...config, closeTime: e.target.value })}
              />
            </div>
            <Input
              label="GCash Number"
              value={config.gcashNumber ?? ""}
              onChange={(e) => setConfig({ ...config, gcashNumber: e.target.value || null })}
              placeholder="09XXXXXXXXX"
            />
          </div>
        </Card>

        <Card>
          <h2 className="font-heading font-semibold text-lg mb-4">Announcement</h2>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Announcement Text</label>
              <textarea
                value={config.announcementText ?? ""}
                onChange={(e) => setConfig({ ...config, announcementText: e.target.value || null })}
                rows={2}
                className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-muted outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
                placeholder="Enter announcement text..."
              />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.announcementActive}
                onChange={(e) => setConfig({ ...config, announcementActive: e.target.checked })}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm font-medium text-foreground">Show announcement banner</span>
            </label>
          </div>
        </Card>

        <Card>
          <h2 className="font-heading font-semibold text-lg mb-4">Maintenance</h2>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={config.maintenanceMode}
              onChange={(e) => setConfig({ ...config, maintenanceMode: e.target.checked })}
              className="w-4 h-4 accent-primary"
            />
            <div>
              <p className="text-sm font-medium text-foreground">Enable Maintenance Mode</p>
              <p className="text-xs text-muted">Customers will see the maintenance page</p>
            </div>
          </label>
        </Card>

        <Button type="submit" loading={saving} size="lg">
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </form>
    </div>
  );
}
