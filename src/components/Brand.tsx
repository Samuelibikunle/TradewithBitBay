import styles from "./brand.module.css";
import { Icon } from "./Icon";

export function Brand({ stacked = false }: { stacked?: boolean }) {
  return (
    <span className={`${styles.brand} ${stacked ? styles.stacked : ""}`}>
      <span className={styles.mark}>
        <Icon name="cube" size={stacked ? 24 : 22} />
      </span>
      <span className={styles.words}>
        <span className={styles.name}>
          Tradewith<span className={styles.accent}>bitbay</span>
        </span>
      </span>
    </span>
  );
}
