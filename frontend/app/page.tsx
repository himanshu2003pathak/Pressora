import UploadUI from './components/UploadUI';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import styles from './page.module.css';
import { 
  Target, 
  Layers, 
  Download, 
  SlidersHorizontal,
  CheckCircle,
  FileDown
} from 'lucide-react';

export default function Home() {
  return (
    <div className={styles.pageWrapper}>
      <Header />
      
      <main className={styles.main}>
        {/* Hero Section */}
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroBadge}>
            <span className={styles.heroBadgeDot}></span>
            <span>Intelligent Document Compression</span>
          </div>
          
          <h1 id="hero-title" className={styles.title}>
            Compress PDFs. Keep what matters.
          </h1>
          
          <p className={styles.subtitle}>
            Stop guessing with blunt presets. Specify your exact target file size, and Pressora calibrates compression automatically until it fits—without sacrificing readability.
          </p>

          <div className={styles.heroHighlights}>
            <div className={styles.highlightItem}>
              <CheckCircle size={15} className={styles.highlightIcon} />
              <span>Target-size precision</span>
            </div>
            <div className={styles.highlightItem}>
              <CheckCircle size={15} className={styles.highlightIcon} />
              <span>Font & metadata stripping</span>
            </div>
            <div className={styles.highlightItem}>
              <CheckCircle size={15} className={styles.highlightIcon} />
              <span>No watermarks</span>
            </div>
          </div>
        </section>

        {/* Upload & Workspace Section */}
        <section id="compress" className={styles.workspaceSection} aria-label="PDF Compression Tool">
          <div className={styles.layoutGrid}>
            <div className={styles.workspaceMain}>
              <UploadUI />
            </div>
            <Sidebar />
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className={styles.featuresSection} aria-labelledby="features-title">
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Core Capabilities</span>
            <h2 id="features-title" className={styles.sectionTitle}>
              Designed for accuracy, not generic guesses
            </h2>
            <p className={styles.sectionDescription}>
              Most compressors crush documents into one fixed quality setting. Pressora treats compression as a goal-oriented search.
            </p>
          </div>

          <div className={styles.featuresGrid}>
            <div className={styles.featureCard}>
              <div className={styles.featureIconBox}>
                <Target size={22} />
              </div>
              <h3 className={styles.featureCardTitle}>Target-Size Control</h3>
              <p className={styles.featureCardText}>
                Need a PDF under 2 MB for an online portal or email limit? Tell us the ceiling and the server converges to the lowest compression needed.
              </p>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconBox}>
                <Layers size={22} />
              </div>
              <h3 className={styles.featureCardTitle}>Two-Pass Architecture</h3>
              <p className={styles.featureCardText}>
                Runs a lossless structural cleanup pass first—stripping redundant metadata and subsetting fonts—before touching image quality.
              </p>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconBox}>
                <SlidersHorizontal size={22} />
              </div>
              <h3 className={styles.featureCardTitle}>Quality Floor Guard</h3>
              <p className={styles.featureCardText}>
                Set a DPI threshold or JPEG quality floor so text remains legible and scanned records never become blurry or unreadable.
              </p>
            </div>

            <div className={styles.featureCard}>
              <div className={styles.featureIconBox}>
                <Download size={22} />
              </div>
              <h3 className={styles.featureCardTitle}>Instant Direct Downloads</h3>
              <p className={styles.featureCardText}>
                No waiting for email links or mandatory registration. Download your optimized PDF immediately in a single seamless flow.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className={styles.howItWorksSection} aria-labelledby="how-it-works-title">
          <div className={styles.sectionHeader}>
            <span className={styles.sectionEyebrow}>Simple Workflow</span>
            <h2 id="how-it-works-title" className={styles.sectionTitle}>
              How Pressora works in three steps
            </h2>
          </div>

          <div className={styles.stepsGrid}>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>1</div>
              <h3 className={styles.stepTitle}>Upload your document</h3>
              <p className={styles.stepDescription}>
                Drag and drop your PDF or browse from your desktop. Files up to 50 MB are supported.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>2</div>
              <h3 className={styles.stepTitle}>Define your target</h3>
              <p className={styles.stepDescription}>
                Enter the exact MB or KB limit required, or choose a minimum DPI quality floor for images.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>3</div>
              <h3 className={styles.stepTitle}>Download the result</h3>
              <p className={styles.stepDescription}>
                Our iterative engine searches for the best fit and serves your compressed PDF immediately.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          <div className={styles.footerBrand}>
            <div className={styles.footerLogo}>
              <div className={styles.footerLogoIcon}>
                <FileDown size={16} />
              </div>
              <span className={styles.footerLogoText}>Pressora</span>
            </div>
            <p className={styles.footerTagline}>
              Intelligent, target-size PDF optimization for students, professionals, and teams.
            </p>
          </div>

          <div className={styles.footerLinksGrid}>
            <div className={styles.footerCol}>
              <span className={styles.footerColHeader}>Product</span>
              <a href="#compress" className={styles.footerLink}>Compress PDF</a>
              <a href="#features" className={styles.footerLink}>Features</a>
              <a href="#how-it-works" className={styles.footerLink}>How it Works</a>
            </div>

            <div className={styles.footerCol}>
              <span className={styles.footerColHeader}>Features</span>
              <a href="#compress" className={styles.footerLink}>Target-Size Search</a>
              <a href="#compress" className={styles.footerLink}>Font Subsetting</a>
              <a href="#compress" className={styles.footerLink}>Metadata Stripping</a>
            </div>

            <div className={styles.footerCol}>
              <span className={styles.footerColHeader}>Security</span>
              <span className={styles.footerTextItem}>On-demand processing</span>
              <span className={styles.footerTextItem}>Auto-expiring storage</span>
              <span className={styles.footerTextItem}>No data selling</span>
            </div>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <p className={styles.copyright}>
            &copy; {new Date().getFullYear()} Pressora. All rights reserved.
          </p>
          <div className={styles.footerBottomLinks}>
            <a href="#compress" className={styles.footerBottomLink}>Privacy</a>
            <span className={styles.footerDot}>&bull;</span>
            <a href="#compress" className={styles.footerBottomLink}>Terms</a>
            <span className={styles.footerDot}>&bull;</span>
            <a href="#compress" className={styles.footerBottomLink}>Security</a>
          </div>
        </div>
      </footer>

      <AuthModal />
    </div>
  );
}
