# A4 PDF pagination review

Reviewed the after-capture PDFs rendered at A4 size (595 × 841.9 pt) for `/print/complaint` and `/print/report`. No text or tables were clipped at the page boundaries.

| Route / role | Pages | Visual result | Baseline comparison |
| --- | ---: | --- | --- |
| `/print/complaint` — barangay and municipal admin | 2 | The acknowledgment, details, and signatures fit on page 1; page 2 contains only the small follow-up/footer copy near the top, leaving most of the sheet blank. | Same footer-only second page in the before-capture PDFs. |
| `/print/report` — barangay admin | 1 | All report sections and sign-off fit on one page. | No pagination regression. |
| `/print/report` — municipal admin | 2 | The summary and barangay distribution are on page 1; categories and sign-off continue at the top of page 2, with substantial whitespace below. | Same two-page split and content placement in the before-capture PDF. |

The two sparse second pages are pre-existing print-layout issues, not introduced by the public-page redesign. They were left unchanged to preserve the requested redesign scope; address them in a separate print-layout follow-up if desired.
