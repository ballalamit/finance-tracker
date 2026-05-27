declare module 'pdf-parse' {
  interface PDFData {
    text: string;
    numpages: number;
    info: any;
  }
  interface PDFOptions {
    password?: string;
    max?: number;
    [key: string]: any;
  }
  function pdf(buffer: Buffer, options?: PDFOptions): Promise<PDFData>;
  export = pdf;
}
