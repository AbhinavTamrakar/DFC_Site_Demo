import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dhangadhi FC",
    short_name: "Dhangadhi FC",
    description: "Dhangadhi FC club portfolio and demo club store.",
    start_url: "/",
    display: "standalone",
    background_color: "#07112B",
    theme_color: "#07112B",
    icons: [
      {
        src: "/images/crest.png",
        sizes: "447x447",
        type: "image/png",
      },
    ],
  };
}
