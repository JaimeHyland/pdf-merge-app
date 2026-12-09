import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Our mission | PDF Merge',
  description: 'Our mission is to provide useful services genuinely free, without compromising your privacy.',
}

export default function MissionPage() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">P</span> PDF Merge</Link>
          <a className="header-note" href="/mission" aria-current="page"><span aria-hidden="true">●</span> Private by design</a>
        </div>
      </header>
      <main className="mission-content">
        <Link className="mission-back" href="/">&larr; Back to homepage</Link>
        <article className="mission-article">
          <h1>Genuinely free. Genuinely private.</h1>
          <p>It used to be difficult and expensive to build even quite simple websites offering small, everyday administrative services such as merging PDF files, converting files from one format to another, reordering pages and so on.</p>
          <p>To make the development effort involved in providing such services pay, providers of supposedly free services found various ways of making them pay for themselves. These ranged from collecting data from service users and effectively &quot;making the free user the product&quot;, to providing only a limited range of services or restricting the size of uploads and downloads, and sometimes considerably worse.</p>
          <p>The advent of AI makes it much cheaper and quicker to put such services together. It also makes it possible to provide them genuinely free: without charging users money, exploiting their personal data or imposing artificial restrictions on what they can do.</p>
          <p>The mission of this site is to provide useful everyday services on that basis. We hope to cover the much-reduced cost of developing and maintaining them through voluntary contributions from people and organisations who can afford to contribute, like what we do and positively want to support our work.</p>
          <p><strong>Useful services, genuinely free, without exploiting users or compromising their privacy.</strong></p>
          <hr />
          <h2>What we do &mdash; and what we don&apos;t</h2>
          <p>The principles behind this site are reflected in the way we build and operate its services.</p>
          <h3>We don&apos;t make users the product</h3>
          <p>We don&apos;t collect additional personal data for advertising, profiling, resale or other commercial purposes. We don&apos;t use advertising or tracking to make money from visitors.</p>
          <p>This doesn&apos;t mean that ordinary technical information associated with visiting a website can never be processed by hosting providers or other infrastructure services. It means that we don&apos;t build our business around collecting and exploiting information about our users.</p>
          <h3>We don&apos;t deliberately cripple free services</h3>
          <p>We don&apos;t withhold essential functionality, impose artificial file-size or usage restrictions to push people towards paid versions, or make users pay to remove limitations that we&apos;ve deliberately introduced.</p>
          <p>There may be genuine technical limits where necessary, but they shouldn&apos;t be disguised commercial restrictions.</p>
          <h3>We process files locally wherever practical</h3>
          <p>Wherever technically and practically possible, file manipulation takes place directly in your browser, on your own device.</p>
          <p>This means that your files don&apos;t need to be uploaded to our servers for processing, avoiding an unnecessary transfer of potentially private information. Where a particular service genuinely requires server-side processing, we should make that clear rather than imply that the processing takes place locally.</p>
          <h3>We keep things simple</h3>
          <p>We want to provide useful tools that do what people need them to do, without unnecessary accounts, subscriptions, advertising, complications or hidden costs.</p>
          <p>Our aim is straightforward: to make everyday online utilities available without asking users to surrender more than is necessary to use them.</p>
        </article>
      </main>
      <footer><span>PDF Merge</span><span>Simple tools. Your files stay yours.</span></footer>
    </div>
  )
}
