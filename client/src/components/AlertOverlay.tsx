import { useEffect, useState } from "react";
import { ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmergencyCallButton, type EmergencyContactData } from "./EmergencyContact";

interface AlertOverlayProps {
  visible: boolean;
  message: string;
  fatigueScore: number;
  onDismiss: () => void;
  emergencyContact: EmergencyContactData | null;
}

export default function AlertOverlay({ visible, message, fatigueScore, onDismiss, emergencyContact }: AlertOverlayProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (visible) {
      setShow(true);
    } else {
      const timer = setTimeout(() => setShow(false), 500);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!show) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      data-testid="alert-overlay"
    >
      <div className={`bg-red-600 dark:bg-red-700 text-white rounded-lg p-6 mx-4 max-w-md w-full shadow-2xl transition-all duration-300 ${
        visible ? "scale-100" : "scale-95"
      }`}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-full animate-pulse">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">DROWSINESS ALERT</h3>
              <p className="text-sm text-white/80">Fatigue Score: {fatigueScore.toFixed(1)}</p>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="text-white no-default-hover-elevate no-default-active-elevate"
            onClick={onDismiss}
            data-testid="button-dismiss-alert"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-sm text-white/90 mb-4">{message}</p>
        <div className="flex gap-2">
          <EmergencyCallButton contact={emergencyContact} />
          <Button
            variant="secondary"
            size="sm"
            onClick={onDismiss}
            className="flex-1"
            data-testid="button-acknowledge-alert"
          >
            I'm Alert - Continue Driving
          </Button>
        </div>
      </div>
    </div>
  );
}
