import UploadUI from './components/UploadUI';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import styles from './page.module.css';

export default function Home() {
  return (
    <>
      <Header />
      <main className={styles.main}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Pressora</h1>
        <p className={styles.subtitle}>
          Stop guessing with generic presets. Tell us exactly how small you need your file, and we'll compress it intelligently until it fits.
        </p>
      </div>

      <div className={styles.layoutGrid}>
        <div className={styles.workspace}>
          <UploadUI />
        </div>
        <Sidebar />
      </div>
    </main>
      <AuthModal />
    </>
  );
}
