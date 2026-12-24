/** Every string `PdfViewer` shows, each with an English default. */
export interface PdfLabels {
  /** The viewer's name when the document has no title. */
  readonly documentLabel: string;
  readonly toolbarLabel: string;
  readonly previousPageLabel: string;
  readonly nextPageLabel: string;
  readonly pageNumberLabel: string;
  /** Beside the page box: how many pages there are. */
  readonly pageCountLabel: (total: number) => string;
  /** Each page's group, and its thumbnail. */
  readonly pageLabel: (page: number, total: number) => string;
  readonly zoomOutLabel: string;
  readonly zoomInLabel: string;
  readonly zoomLabel: string;
  readonly pageWidthLabel: string;
  readonly pageFitLabel: string;
  readonly autoZoomLabel: string;
  readonly searchLabel: string;
  readonly previousMatchLabel: string;
  readonly nextMatchLabel: string;
  readonly matchesLabel: (index: number, total: number) => string;
  readonly noMatchesLabel: string;
  readonly sidebarLabel: string;
  readonly outlineLabel: string;
  readonly thumbnailsLabel: string;
  readonly downloadLabel: string;
  readonly printLabel: string;
  readonly goToPageLabel: (page: number) => string;
  readonly loadingLabel: string;
  readonly errorLabel: string;
  readonly noTextLabel: string;
  readonly passwordLabel: string;
  readonly wrongPasswordLabel: string;
  readonly openLabel: string;
  readonly cancelLabel: string;
}

export const defaultLabels: PdfLabels = {
  documentLabel: 'Document',
  toolbarLabel: 'Document tools',
  previousPageLabel: 'Previous page',
  nextPageLabel: 'Next page',
  pageNumberLabel: 'Page',
  pageCountLabel: (total) => `of ${total}`,
  pageLabel: (page, total) => `Page ${page} of ${total}`,
  zoomOutLabel: 'Zoom out',
  zoomInLabel: 'Zoom in',
  zoomLabel: 'Zoom',
  pageWidthLabel: 'Fit width',
  pageFitLabel: 'Fit page',
  autoZoomLabel: 'Automatic',
  searchLabel: 'Find in document',
  previousMatchLabel: 'Previous match',
  nextMatchLabel: 'Next match',
  matchesLabel: (index, total) => `${index} of ${total} matches`,
  noMatchesLabel: 'No matches',
  sidebarLabel: 'Show sidebar',
  outlineLabel: 'Outline',
  thumbnailsLabel: 'Pages',
  downloadLabel: 'Download',
  printLabel: 'Print',
  goToPageLabel: (page) => `Go to page ${page}`,
  loadingLabel: 'Loading document…',
  errorLabel: 'This document could not be displayed',
  noTextLabel: 'This document has no text layer',
  passwordLabel: 'Password',
  wrongPasswordLabel: 'That password is not right. Try again.',
  openLabel: 'Open',
  cancelLabel: 'Cancel',
};
