import { RoadmapActivityLoader } from "../RoadmapLoader/RoadmapLoader";
import styles from "./ActivityLoader.module.scss";

export function ActivityLoader({ title, description }: { title: string; description?: string }) {
  return <div className={styles.loader}><RoadmapActivityLoader title={title} description={description} /></div>;
}
