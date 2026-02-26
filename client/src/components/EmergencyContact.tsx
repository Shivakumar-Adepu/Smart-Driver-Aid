import { useState } from "react";
import { Phone, UserPlus, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const STORAGE_KEY = "driveguard_emergency_contact";

export interface EmergencyContactData {
  name: string;
  phone: string;
}

export function getEmergencyContact(): EmergencyContactData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.name && parsed.phone) return parsed;
    }
  } catch {}
  return null;
}

function saveEmergencyContact(data: EmergencyContactData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

interface EmergencyContactSetupProps {
  onClose: () => void;
  onSave: (contact: EmergencyContactData) => void;
}

export function EmergencyContactSetup({ onClose, onSave }: EmergencyContactSetupProps) {
  const existing = getEmergencyContact();
  const [name, setName] = useState(existing?.name || "");
  const [phone, setPhone] = useState(existing?.phone || "");

  function handleSave() {
    if (name.trim() && phone.trim()) {
      const contact = { name: name.trim(), phone: phone.trim() };
      saveEmergencyContact(contact);
      onSave(contact);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" data-testid="emergency-contact-modal">
      <Card className="p-5 mx-4 max-w-sm w-full shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-red-500/10">
              <Phone className="w-4 h-4 text-red-500" />
            </div>
            <h3 className="font-semibold text-sm">Emergency Contact</h3>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-emergency-setup">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mb-4">
          This contact will be shown during critical drowsiness alerts so you can quickly call for help.
        </p>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Contact Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Mom, Partner, Friend"
              className="w-full px-3 py-2 text-sm rounded-md border bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              data-testid="input-emergency-name"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="e.g. +1 555-123-4567"
              className="w-full px-3 py-2 text-sm rounded-md border bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              data-testid="input-emergency-phone"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={!name.trim() || !phone.trim()}
            className="w-full"
            data-testid="button-save-emergency"
          >
            <Check className="w-4 h-4 mr-1" />
            Save Contact
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface EmergencyContactBadgeProps {
  onClick: () => void;
  contact: EmergencyContactData | null;
}

export function EmergencyContactBadge({ onClick, contact }: EmergencyContactBadgeProps) {
  if (contact) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={onClick}
        className="border-red-300 dark:border-red-700 text-red-600 dark:text-red-400"
        data-testid="button-edit-emergency"
      >
        <Phone className="w-4 h-4 mr-1" />
        {contact.name}
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      data-testid="button-setup-emergency"
    >
      <UserPlus className="w-4 h-4 mr-1" />
      Emergency Contact
    </Button>
  );
}

interface EmergencyCallButtonProps {
  contact: EmergencyContactData | null;
}

export function EmergencyCallButton({ contact }: EmergencyCallButtonProps) {
  if (!contact) return null;

  return (
    <a
      href={`tel:${contact.phone}`}
      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-white text-red-600 font-bold text-sm rounded-md hover:bg-white/90 transition-colors flex-1"
      data-testid="button-call-emergency"
    >
      <Phone className="w-4 h-4" />
      Call {contact.name}
    </a>
  );
}
