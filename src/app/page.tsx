import Homepage from "@/components/homepage";
import portfolio from "@/data/portfolio.json";
import media from "@/data/media.json";

export default function Home() {
  return <Homepage portfolio={portfolio} media={media} />;
}
