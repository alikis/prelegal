"use client";

import { useRef, useState } from "react";
import { NdaFormData } from "@/lib/ndaTypes";

interface Props {
  data: NdaFormData;
}

function val(v: string, fallback: string) {
  return v.trim() || fallback;
}

function Blank({ value, placeholder }: { value: string; placeholder: string }) {
  if (value.trim()) {
    return <span className="font-medium">{value}</span>;
  }
  return (
    <span className="italic text-gray-400 border-b border-dashed border-gray-300">
      {placeholder}
    </span>
  );
}

export default function NdaPreview({ data }: Props) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const mndaTerm =
    data.mndaTermType === "expires"
      ? `Expires ${val(data.mndaTermYears, "1")} year(s) from Effective Date.`
      : "Continues until terminated in accordance with the terms of the MNDA.";

  const confidentialityTerm =
    data.confidentialityType === "years"
      ? `${val(data.confidentialityYears, "1")} year(s) from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`
      : "In perpetuity.";

  const handleDownload = async () => {
    if (!previewRef.current || downloading) return;
    setDownloading(true);
    try {
      const { toCanvas } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      const node = previewRef.current;
      const canvas = await toCanvas(node, {
        pixelRatio: 2,
        canvasWidth: node.scrollWidth,
        canvasHeight: node.scrollHeight,
        width: node.scrollWidth,
        height: node.scrollHeight,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * pageWidth) / canvas.width;

      let position = 0;
      let remaining = imgHeight;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      remaining -= pageHeight;

      while (remaining > 0) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        remaining -= pageHeight;
      }

      const party1 = val(data.party1Company, "party1");
      const party2 = val(data.party2Company, "party2");
      pdf.save(`mutual-nda-${party1}-${party2}.pdf`.replace(/\s+/g, "-").toLowerCase());
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Sticky toolbar */}
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white border-b border-gray-200 px-6 py-3">
        <span className="text-sm font-medium text-gray-500">Preview</span>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60 transition-colors"
        >
          {downloading ? (
            <>
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Generating PDF…
            </>
          ) : (
            <>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download PDF
            </>
          )}
        </button>
      </div>

      {/* Document */}
      <div className="flex-1 overflow-y-auto bg-gray-100 px-6 py-8">
        <div
          ref={previewRef}
          className="mx-auto max-w-2xl bg-white px-10 py-10 shadow-sm text-sm leading-relaxed text-gray-800 font-serif"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          {/* Title */}
          <h1 className="text-xl font-bold text-center mb-1 font-sans">
            Mutual Non-Disclosure Agreement
          </h1>
          <p className="text-xs text-center text-gray-400 mb-8 font-sans">
            Common Paper MNDA Standard Terms Version 1.0
          </p>

          {/* Cover Page heading */}
          <h2 className="text-base font-bold mb-4 font-sans border-b pb-1">Cover Page</h2>

          {/* Purpose */}
          <div className="mb-4">
            <p className="font-semibold font-sans text-xs uppercase tracking-wide text-gray-500 mb-1">Purpose</p>
            <p className="text-xs text-gray-400 italic mb-1">How Confidential Information may be used</p>
            <Blank value={data.purpose} placeholder="Purpose not specified" />
          </div>

          {/* Effective Date */}
          <div className="mb-4">
            <p className="font-semibold font-sans text-xs uppercase tracking-wide text-gray-500 mb-1">Effective Date</p>
            <Blank value={data.effectiveDate} placeholder="Date not specified" />
          </div>

          {/* MNDA Term */}
          <div className="mb-4">
            <p className="font-semibold font-sans text-xs uppercase tracking-wide text-gray-500 mb-1">MNDA Term</p>
            <p>{mndaTerm}</p>
          </div>

          {/* Term of Confidentiality */}
          <div className="mb-4">
            <p className="font-semibold font-sans text-xs uppercase tracking-wide text-gray-500 mb-1">Term of Confidentiality</p>
            <p className="text-xs text-gray-400 italic mb-1">How long Confidential Information is protected</p>
            <p>{confidentialityTerm}</p>
          </div>

          {/* Governing Law */}
          <div className="mb-4">
            <p className="font-semibold font-sans text-xs uppercase tracking-wide text-gray-500 mb-1">Governing Law &amp; Jurisdiction</p>
            <p>Governing Law: <Blank value={data.governingLaw} placeholder="State not specified" /></p>
            <p>Jurisdiction: <Blank value={data.jurisdiction} placeholder="Jurisdiction not specified" /></p>
          </div>

          {/* Signature Table */}
          <div className="mb-6">
            <p className="text-xs text-gray-500 mb-3 font-sans">
              By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.
            </p>
            <table className="w-full border-collapse text-xs font-sans">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 px-3 py-2 text-left w-1/3"></th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-1/3">PARTY 1</th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-1/3">PARTY 2</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Company", data.party1Company, data.party2Company],
                  ["Print Name", data.party1Name, data.party2Name],
                  ["Title", data.party1Title, data.party2Title],
                  ["Notice Address", data.party1Address, data.party2Address],
                  ["Signature", "", ""],
                  ["Date", "", ""],
                ].map(([label, v1, v2]) => (
                  <tr key={label}>
                    <td className="border border-gray-300 px-3 py-2 font-semibold text-gray-600">{label}</td>
                    <td className="border border-gray-300 px-3 py-2 text-center min-h-[2rem]">{v1}</td>
                    <td className="border border-gray-300 px-3 py-2 text-center min-h-[2rem]">{v2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-gray-400 mb-10 font-sans">
            Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under CC BY 4.0.
          </p>

          {/* Standard Terms */}
          <hr className="border-gray-300 mb-8" />
          <h2 className="text-base font-bold mb-6 font-sans border-b pb-1">Standard Terms</h2>

          {[
            {
              n: 1,
              title: "Introduction",
              body: `This Mutual Non-Disclosure Agreement (which incorporates these Standard Terms and the Cover Page) ("MNDA") allows each party ("Disclosing Party") to disclose or make available information in connection with the Purpose which (1) the Disclosing Party identifies to the receiving party ("Receiving Party") as "confidential", "proprietary", or the like or (2) should be reasonably understood as confidential or proprietary due to its nature and the circumstances of its disclosure ("Confidential Information"). Each party's Confidential Information also includes the existence and status of the parties' discussions and information on the Cover Page. Confidential Information includes technical or business information, product designs or roadmaps, requirements, pricing, security and compliance documentation, technology, inventions and know-how. To use this MNDA, the parties must complete and sign a cover page incorporating these Standard Terms ("Cover Page"). Each party is identified on the Cover Page and capitalized terms have the meanings given herein or on the Cover Page.`,
            },
            {
              n: 2,
              title: "Use and Protection of Confidential Information",
              body: `The Receiving Party shall: (a) use Confidential Information solely for the Purpose; (b) not disclose Confidential Information to third parties without the Disclosing Party's prior written approval, except that the Receiving Party may disclose Confidential Information to its employees, agents, advisors, contractors and other representatives having a reasonable need to know for the Purpose, provided these representatives are bound by confidentiality obligations no less protective of the Disclosing Party than the applicable terms in this MNDA and the Receiving Party remains responsible for their compliance with this MNDA; and (c) protect Confidential Information using at least the same protections the Receiving Party uses for its own similar information but no less than a reasonable standard of care.`,
            },
            {
              n: 3,
              title: "Exceptions",
              body: `The Receiving Party's obligations in this MNDA do not apply to information that it can demonstrate: (a) is or becomes publicly available through no fault of the Receiving Party; (b) it rightfully knew or possessed prior to receipt from the Disclosing Party without confidentiality restrictions; (c) it rightfully obtained from a third party without confidentiality restrictions; or (d) it independently developed without using or referencing the Confidential Information.`,
            },
            {
              n: 4,
              title: "Disclosures Required by Law",
              body: `The Receiving Party may disclose Confidential Information to the extent required by law, regulation or regulatory authority, subpoena or court order, provided (to the extent legally permitted) it provides the Disclosing Party reasonable advance notice of the required disclosure and reasonably cooperates, at the Disclosing Party's expense, with the Disclosing Party's efforts to obtain confidential treatment for the Confidential Information.`,
            },
            {
              n: 5,
              title: "Term and Termination",
              body: `This MNDA commences on the Effective Date and expires at the end of the MNDA Term. Either party may terminate this MNDA for any or no reason upon written notice to the other party. The Receiving Party's obligations relating to Confidential Information will survive for the Term of Confidentiality, despite any expiration or termination of this MNDA.`,
            },
            {
              n: 6,
              title: "Return or Destruction of Confidential Information",
              body: `Upon expiration or termination of this MNDA or upon the Disclosing Party's earlier request, the Receiving Party will: (a) cease using Confidential Information; (b) promptly after the Disclosing Party's written request, destroy all Confidential Information in the Receiving Party's possession or control or return it to the Disclosing Party; and (c) if requested by the Disclosing Party, confirm its compliance with these obligations in writing. As an exception to subsection (b), the Receiving Party may retain Confidential Information in accordance with its standard backup or record retention policies or as required by law, but the terms of this MNDA will continue to apply to the retained Confidential Information.`,
            },
            {
              n: 7,
              title: "Proprietary Rights",
              body: `The Disclosing Party retains all of its intellectual property and other rights in its Confidential Information and its disclosure to the Receiving Party grants no license under such rights.`,
            },
            {
              n: 8,
              title: "Disclaimer",
              body: `ALL CONFIDENTIAL INFORMATION IS PROVIDED "AS IS", WITH ALL FAULTS, AND WITHOUT WARRANTIES, INCLUDING THE IMPLIED WARRANTIES OF TITLE, MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.`,
            },
            {
              n: 9,
              title: "Governing Law and Jurisdiction",
              body: `This MNDA and all matters relating hereto are governed by, and construed in accordance with, the laws of the State of ${val(data.governingLaw, "[Governing Law]")}, without regard to the conflict of laws provisions of such ${val(data.governingLaw, "[Governing Law]")}. Any legal suit, action, or proceeding relating to this MNDA must be instituted in the federal or state courts located in ${val(data.jurisdiction, "[Jurisdiction]")}. Each party irrevocably submits to the exclusive jurisdiction of such ${val(data.jurisdiction, "[Jurisdiction]")} in any such suit, action, or proceeding.`,
            },
            {
              n: 10,
              title: "Equitable Relief",
              body: `A breach of this MNDA may cause irreparable harm for which monetary damages are an insufficient remedy. Upon a breach of this MNDA, the Disclosing Party is entitled to seek appropriate equitable relief, including an injunction, in addition to its other remedies.`,
            },
            {
              n: 11,
              title: "General",
              body: `Neither party has an obligation under this MNDA to disclose Confidential Information to the other or proceed with any proposed transaction. Neither party may assign this MNDA without the prior written consent of the other party, except that either party may assign this MNDA in connection with a merger, reorganization, acquisition or other transfer of all or substantially all its assets or voting securities. Any assignment in violation of this Section is null and void. This MNDA will bind and inure to the benefit of each party's permitted successors and assigns. Waivers must be signed by the waiving party's authorized representative and cannot be implied from conduct. If any provision of this MNDA is held unenforceable, it will be limited to the minimum extent necessary so the rest of this MNDA remains in effect. This MNDA (including the Cover Page) constitutes the entire agreement of the parties with respect to its subject matter, and supersedes all prior and contemporaneous understandings, agreements, representations, and warranties, whether written or oral, regarding such subject matter. This MNDA may only be amended, modified, waived, or supplemented by an agreement in writing signed by both parties. Notices, requests and approvals under this MNDA must be sent in writing to the email or postal addresses on the Cover Page and are deemed delivered on receipt. This MNDA may be executed in counterparts, including electronic copies, each of which is deemed an original and which together form the same agreement.`,
            },
          ].map(({ n, title, body }) => (
            <div key={n} className="mb-4">
              <p>
                <span className="font-bold font-sans">{n}. {title}.</span>{" "}
                {body}
              </p>
            </div>
          ))}

          <p className="text-xs text-gray-400 mt-8 font-sans">
            Common Paper Mutual Non-Disclosure Agreement Version 1.0 free to use under CC BY 4.0.
          </p>
        </div>
      </div>
    </div>
  );
}
