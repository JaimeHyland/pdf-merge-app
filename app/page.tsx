import PdfTools from './PdfTools'

export default function HomePage() {
  return (
    <div className="site-shell">
      <header className="site-header"><div className="header-inner"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true">P</span> PDF Merge</a><a className="header-note" href="/mission"><span aria-hidden="true">●</span> Private by design</a></div></header>
      <main id="top" className="main-content">
        <section className="intro" aria-labelledby="page-title">
          <span className="eyebrow">A SIMPLE, PRIVATE PDF TOOL</span>
          <h1 id="page-title">Your PDFs, <span>your way.</span></h1>
          <p>Merge, reorder, delete or split PDF pages in a few clicks. Free, easy, and entirely in your browser.</p>
        </section>
        <PdfTools />
        <section className="features" aria-label="How it works"><div><span>01</span><h3>Add your files</h3><p>Choose an operation and add your PDFs.</p></div><div><span>02</span><h3>Choose your pages</h3><p>Arrange, remove or split pages as needed.</p></div><div><span>03</span><h3>Save your PDF</h3><p>Download your document straight to your device.</p></div></section>
        <div className="privacy-note"><strong>Made for peace of mind.</strong> Your documents are processed locally in your browser and are never uploaded to a server. No account or installation needed.</div>
      </main>
      <footer><span>PDF Merge</span><span>Simple tools. Your files stay yours.</span></footer>
    </div>
  )
}
