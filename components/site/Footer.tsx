import Link from 'next/link';

export function Footer() {
  return (
    <footer>
      <div className="footer-links">
        <Link href="/services">Services</Link>
        <Link href="/gallery">Portfolio</Link>
        <Link href="/request">Request a quote</Link>
        <Link href="/projects">Projects</Link>
        <Link href="/about">About</Link>
        <Link href="/journal">Journal</Link>
        <Link href="/documents">Certificates</Link>
        <Link href="/cv">CV</Link>
        <Link href="/contact">Contact</Link>
      </div>
      <p>
        © {new Date().getFullYear()} <span>TIMTIML</span> — websites, mobile apps &amp; graphic design.
      </p>
    </footer>
  );
}
