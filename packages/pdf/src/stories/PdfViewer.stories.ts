// oxlint-disable-next-line import/default -- Vite's `?url` import gives the file's URL, not the module.
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Meta, StoryObj } from '@storybook/sveltekit';
import report from '../../tests/fixtures/report.pdf?url';
import scan from '../../tests/fixtures/scan.pdf?url';
import PdfViewer from '../lib/PdfViewer.svelte';

/** A tagged three-page report: search, zoom, bookmarks and thumbnails. */
const meta = {
  title: 'Documents/PdfViewer',
  component: PdfViewer,
  tags: ['autodocs'],
  args: { src: report, workerSrc, style: 'height: 640px' },
} satisfies Meta<typeof PdfViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Report: Story = {};

export const WithSidebar: Story = { args: { sidebarOpen: true } };

export const FitPage: Story = { args: { zoom: 'page-fit' } };

/** An image-only scan has no text to select or search, and says so. */
export const Scanned: Story = { args: { src: scan } };

export const NoToolbar: Story = { args: { toolbar: false } };
