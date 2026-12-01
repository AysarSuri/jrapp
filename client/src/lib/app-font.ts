/** App-wide UI + report typeface: Rubik Medium (500). */
export const APP_FONT_FAMILY = "'Rubik', 'ReportFont', sans-serif";
export const APP_FONT_WEIGHT = 500;

/** Google Fonts link for Rubik (Arabic + Latin), Medium-focused with Bold available. */
export const APP_FONT_GOOGLE_HREF =
  "https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap";

export const APP_FONT_LINK_TAGS = `
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${APP_FONT_GOOGLE_HREF}" rel="stylesheet">
`;

/** Local @font-face for same-origin print/PDF (Rubik Medium + Bold). */
export function getAppFontFaceCss(origin = typeof window !== "undefined" ? window.location.origin : ""): string {
  const base = origin || "";
  return `
@font-face{font-family:'Rubik';font-style:normal;font-weight:400;src:url('${base}/fonts/rubik-arabic-400.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:'Rubik';font-style:normal;font-weight:400;src:url('${base}/fonts/rubik-latin-400.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Rubik';font-style:normal;font-weight:500;src:url('${base}/fonts/rubik-arabic-500.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:'Rubik';font-style:normal;font-weight:500;src:url('${base}/fonts/rubik-latin-500.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Rubik';font-style:normal;font-weight:700;src:url('${base}/fonts/rubik-arabic-700.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:'Rubik';font-style:normal;font-weight:700;src:url('${base}/fonts/rubik-latin-700.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
`.trim();
}
