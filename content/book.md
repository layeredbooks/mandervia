---
title: "Unreliable Machines"
description: "A gripping legal and technical thriller by J. C. Dashwood, set in the Baltic enclave of Mandervia."
hidemeta: true
---

{{< rawhtml >}}
<style>
  .book-hero {
    display: flex;
    flex-wrap: wrap;
    gap: 2.25rem;
    align-items: center;
    padding: 2rem;
    margin: 0.5rem 0 2.25rem;
    border-radius: 14px;
    background: linear-gradient(135deg, #121923 0%, #1c2633 55%, #231f24 100%);
    color: #eef2f6;
    border: 1px solid rgba(214, 159, 108, 0.28);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.26);
  }
  .book-cover-stage {
    flex: 0 0 230px;
    margin: 0 auto;
    perspective: 900px;
  }
  .book-cover-stage img {
    display: block;
    width: 100%;
    height: auto;
    margin: 0 !important;
    border-radius: 6px;
    box-shadow:
      -10px 16px 32px rgba(0, 0, 0, 0.55),
      0 0 0 1px rgba(255, 224, 188, 0.16);
    transform: rotateY(-7deg);
    transition: transform 0.35s ease, box-shadow 0.35s ease;
  }
  .book-cover-stage img:hover {
    transform: rotateY(0deg) scale(1.02);
    box-shadow:
      0 20px 40px rgba(0, 0, 0, 0.65),
      0 0 0 1px rgba(214, 159, 108, 0.35);
  }
  .book-hero-copy {
    flex: 1 1 300px;
  }
  .book-kicker {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #e4b483;
    background: rgba(228, 180, 131, 0.12);
    border: 1px solid rgba(228, 180, 131, 0.32);
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
    margin-bottom: 0.85rem;
  }
  .book-hero-copy h2 {
    margin: 0 0 0.25rem;
    font-size: 2rem;
    line-height: 1.12;
    color: #ffffff;
    border: none;
  }
  .book-byline {
    font-size: 0.98rem;
    color: #c2ccd6;
    margin-bottom: 1rem;
  }
  .book-tagline {
    font-size: 1.05rem;
    font-weight: 600;
    line-height: 1.45;
    color: #f3d0a8;
    margin: 0 0 0.9rem;
  }
  .book-summary {
    font-size: 0.95rem;
    line-height: 1.65;
    color: #d6dde5;
    margin: 0 0 1.4rem;
  }
  .book-cta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem;
  }
  .book-btn-gold,
  .book-btn-ghost {
    display: inline-block;
    padding: 0.65rem 1.2rem;
    border-radius: 8px;
    font-weight: 700;
    font-size: 0.9rem;
    text-decoration: none !important;
    transition: transform 0.12s ease, opacity 0.15s ease;
  }
  .book-btn-gold {
    background: linear-gradient(135deg, #e2b07d, #c58852);
    color: #16120e !important;
    box-shadow: 0 4px 14px rgba(197, 136, 82, 0.35);
  }
  .book-btn-gold:hover {
    transform: translateY(-1px);
    opacity: 0.95;
  }
  .book-btn-ghost {
    background: rgba(255, 255, 255, 0.08);
    color: #f1f5f9 !important;
    border: 1px solid rgba(255, 255, 255, 0.22);
  }
  .book-btn-ghost:hover {
    background: rgba(255, 255, 255, 0.15);
  }

  .epigraph-pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 1rem;
    margin: 2rem 0;
  }
  .epigraph-box {
    margin: 0;
    padding: 1.15rem 1.35rem;
    border-left: 3px solid #c58852;
    background: var(--entry);
    border-radius: 0 10px 10px 0;
    font-family: Georgia, "Times New Roman", serif;
  }
  .epigraph-part {
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #c58852;
    margin-bottom: 0.4rem;
  }
  .epigraph-box p {
    margin: 0 0 0.5rem;
    font-style: italic;
    font-size: 1rem;
    line-height: 1.58;
  }
  .epigraph-box footer {
    font-style: normal;
    font-family: inherit;
    font-size: 0.82rem;
    color: var(--secondary);
  }

  .thread-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 1rem;
    margin: 1.25rem 0 2.25rem;
  }
  .thread-card {
    background: var(--entry);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1.15rem 1.2rem;
  }
  .thread-year {
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #c58852;
    margin-bottom: 0.35rem;
  }
  .thread-card h3 {
    margin: 0 0 0.45rem;
    font-size: 1.05rem;
  }
  .thread-card p {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.55;
    color: var(--secondary);
  }

  .review-teaser {
    position: relative;
    margin: 2.25rem 0;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid rgba(214, 159, 108, 0.32);
    background: #141b24;
    color: #eef2f6;
  }
  .review-teaser-img {
    display: block;
    width: 100%;
    height: 290px;
    margin: 0 !important;
    border-radius: 0 !important;
    object-fit: cover;
    object-position: center 48%;
    filter: brightness(0.84);
  }
  .review-teaser-body {
    padding: 1.5rem 1.65rem 1.65rem;
    background: linear-gradient(180deg, rgba(20, 27, 36, 0.94) 0%, #141b24 100%);
  }
  .review-teaser-kicker {
    font-size: 0.74rem;
    font-weight: 800;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: #e4b483;
    margin-bottom: 0.5rem;
  }
  .review-teaser-quote {
    font-family: Georgia, "Times New Roman", serif;
    font-style: italic;
    font-size: 1.15rem;
    line-height: 1.55;
    color: #ffffff;
    margin: 0 0 0.75rem;
  }
  .review-teaser-sub {
    font-size: 0.92rem;
    line-height: 1.6;
    color: #c7d1dc;
    margin: 0 0 1.15rem;
  }

  .buy-panel {
    margin: 2rem 0 1rem;
    padding: 1.5rem 1.65rem;
    border-radius: 12px;
    background: var(--entry);
    border: 1px solid var(--border);
  }
  .buy-panel h3 {
    margin: 0 0 0.5rem;
    font-size: 1.25rem;
  }
  .buy-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.25rem;
    font-size: 0.86rem;
    color: var(--secondary);
    margin: 0.75rem 0 1.15rem;
  }
  .buy-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem;
    margin-top: 0.75rem;
  }
  .buy-pill {
    display: inline-block;
    padding: 0.55rem 1.05rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--theme);
    color: var(--primary) !important;
    font-weight: 600;
    font-size: 0.88rem;
    text-decoration: none !important;
  }
  .buy-pill:hover {
    border-color: #c58852;
  }
</style>

<div class="book-hero">
  <div class="book-cover-stage">
    <a href="/images/cover-front.jpg" target="_blank" title="View front cover full size">
      <img src="/images/cover-front.jpg" alt="Unreliable Machines Part I book cover by J. C. Dashwood" />
    </a>
  </div>
  <div class="book-hero-copy">
    <span class="book-kicker">Legal &amp; Technical Thriller · Parts I &amp; II</span>
    <h2>Unreliable Machines</h2>
    <div class="book-byline">by <strong>J. C. Dashwood</strong></div>
    <p class="book-tagline">When technology fails and people pay with their lives, someone has to answer for it.</p>
    <p class="book-summary">
      An autonomous drone swarm spirals out of the sky over a crowded air show. Years earlier, a gene-therapy treatment leaves a child in a coma while clinic and subcontractor point fingers. Set in the rain-washed Baltic enclave of Mandervia, <em>Unreliable Machines</em> follows software engineer Alex Canderville and his colleagues into a tightening web of fragile algorithms, genetic engineering, and corporate liability.
    </p>
    <div class="book-cta-row">
      <a class="book-btn-gold" href="#where-to-buy">Where to Buy</a>
      <a class="book-btn-ghost" href="/book_info/">Read the Review &amp; Closer Look &rarr;</a>
    </div>
  </div>
</div>

<div class="epigraph-pair">
  <blockquote class="epigraph-box">
    <div class="epigraph-part">Part I &middot; Opening Epigraph</div>
    <p>&ldquo;Essentially, all models are wrong, but some are useful.&rdquo;</p>
    <footer>&mdash; George E. P. Box &amp; Norman R. Draper, <em>Empirical Model-Building and Response Surfaces</em></footer>
  </blockquote>
  <blockquote class="epigraph-box">
    <div class="epigraph-part">Part II &middot; Opening Epigraph</div>
    <p>&ldquo;For a successful technology, reality must take precedence over public relations, for nature cannot be fooled.&rdquo;</p>
    <footer>&mdash; Richard P. Feynman, <em>Rogers Commission Report</em></footer>
  </blockquote>
</div>

<div class="thread-grid">
  <div class="thread-card">
    <div class="thread-year">1999 &middot; The Clinic</div>
    <h3>A Misspelt Word</h3>
    <p>When an experimental gene therapy leaves young Olivia Alden in a coma, no one is held accountable. The clinic blames its subcontractor; the subcontractor blames the clinic.</p>
  </div>
  <div class="thread-card">
    <div class="thread-year">2016 &middot; The Air Show</div>
    <h3>Unstable Loops</h3>
    <p>A formation of fixed-wing drones plunges into the crowd. Control engineer Alex Canderville is sentenced to eight years in prison; onboard-software developer Louise Danrey receives probation.</p>
  </div>
  <div class="thread-card">
    <div class="thread-year">2019 &middot; The Offer</div>
    <h3>A Bench in Rehmer Park</h3>
    <p>Offered work-release at biotech startup Crawlerware by Olivia&rsquo;s sister Cara, Alex enters the world of machine-learning DNA design&mdash;just as a death in Rehmer Park echoes 1999.</p>
  </div>
</div>
{{< /rawhtml >}}

## The Full Wraparound Jacket

{{< figure src="/images/cover-spread.jpg" alt="Full wraparound book cover for Unreliable Machines Part I by J. C. Dashwood" caption="Full paperback cover spread for Unreliable Machines — Part I (back cover, spine, and front cover). Click to view full size." link="/images/cover-spread.jpg" target="_blank" align="center" >}}

{{< rawhtml >}}
<div class="review-teaser">
  <img class="review-teaser-img" src="/images/cover-art-banner.jpg" alt="Artwork detail from Unreliable Machines showing fixed-wing drones, shattering binary DNA, and a twilight bench in Rehmer Park" />
  <div class="review-teaser-body">
    <div class="review-teaser-kicker">Inside the Novel &middot; A Reader&rsquo;s Perspective</div>
    <p class="review-teaser-quote">&ldquo;Rarely does a techno-thriller treat both its mathematics and its human beings with this level of quiet, unhurried respect&mdash;part European noir, part courtroom reckoning, and deeply haunting.&rdquo;</p>
    <p class="review-teaser-sub">
      Curious what makes <em>Unreliable Machines</em> feel closer to John le Carr&eacute; meets Michael Crichton than a typical airport thriller? Read an extended, spoiler-free literary appreciation exploring the novel&rsquo;s engineering realism, Hanseatic atmosphere, and moral core.
    </p>
    <a class="book-btn-gold" href="/book_info/">Read the Full Review &amp; Closer Look &rarr;</a>
  </div>
</div>

<div id="where-to-buy" class="buy-panel">
  <h3>Where to Buy</h3>
  <p>
    <em>Unreliable Machines</em> is a two-part novel (<strong>Part I</strong> and <strong>Part II</strong>) published in paperback via <strong>Books on Demand (BoD)</strong> and distributed through major online bookshops.
  </p>
  <div class="buy-meta">
    <span><strong>Author:</strong> J. C. Dashwood</span>
    <span><strong>Format:</strong> Paperback (Two Volumes)</span>
    <span><strong>Setting:</strong> Mandervia &amp; Mander City</span>
    <span><strong>Status:</strong> Upcoming Release</span>
  </div>
  <p style="font-size: 0.9rem; color: var(--secondary); margin-bottom: 0.8rem;">
    Direct store links (BoD, Amazon, and European booksellers) will be posted here as soon as the ISBN listings go live. In the meantime, step inside the world of the novel:
  </p>
  <div class="buy-actions">
    <a class="buy-pill" href="/book_info/">Read the Literary Review &rarr;</a>
    <a class="buy-pill" href="/mandervia/">Maps &amp; History of Mandervia</a>
    <a class="buy-pill" href="/posts/explore-mandervia/">Fly Over Mander City in 3D</a>
  </div>
</div>
{{< /rawhtml >}}
