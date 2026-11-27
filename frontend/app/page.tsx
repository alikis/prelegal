"use client";

import { useState } from "react";
import NdaForm from "@/components/NdaForm";
import NdaPreview from "@/components/NdaPreview";
import { defaultFormData, NdaFormData } from "@/lib/ndaTypes";

export default function Home() {
  const [formData, setFormData] = useState<NdaFormData>(defaultFormData);

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans">
      {/* Left panel — form */}
      <div className="w-96 flex-shrink-0 overflow-y-auto border-r border-gray-200 bg-white">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4">
          <h1 className="text-base font-semibold text-gray-900">Mutual NDA Creator</h1>
          <p className="text-xs text-gray-400 mt-0.5">Fill in the details to generate your agreement</p>
        </div>
        <NdaForm data={formData} onChange={setFormData} />
      </div>

      {/* Right panel — preview */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <NdaPreview data={formData} />
      </div>
    </div>
  );
}
