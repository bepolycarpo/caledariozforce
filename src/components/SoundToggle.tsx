import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { onSoundsChange, setSoundsEnabled, soundsEnabled } from "@/lib/sound-settings";

/** Liga e desliga todos os sons do app neste aparelho. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(soundsEnabled);
  useEffect(() => onSoundsChange(setOn), []);
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setSoundsEnabled(!on)}
      aria-pressed={on}
      className={`justify-start ${className}`}
    >
      {on ? <Volume2 className="h-4 w-4 mr-1.5" /> : <VolumeX className="h-4 w-4 mr-1.5" />}
      {on ? "Sons ligados" : "Sons desligados"}
    </Button>
  );
}
