import React from "react";
import { Crosshair } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MapControlProps } from "../../utils/interface";

export const MapControlButton: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, onClick, children }) => (
  <Button
    variant="outline"
    size="icon"
    className="min-h-[44px] min-w-[44px] bg-background/95 shadow-md"
    onClick={onClick}
    aria-label={label}
  >
    {children}
  </Button>
);

export const MapCurrentTarget: React.FC<MapControlProps> = ({ onClick }) => (
  <div className="map-current-target-container">
    <MapControlButton label="Recenter to current location" onClick={onClick}>
      <Crosshair className="h-5 w-5" />
    </MapControlButton>
  </div>
);
