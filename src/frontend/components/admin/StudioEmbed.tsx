"use client";

import { NextStudio } from "next-sanity/studio";
import baseConfig from "../../../../sanity.config";
import { useMemo } from "react";

export function StudioEmbed({ basePath }: { basePath: string }) {
  const studioConfig = useMemo(() => {
    return {
      ...baseConfig,
      basePath,
    };
  }, [basePath]);

  return <NextStudio config={studioConfig} />;
}

