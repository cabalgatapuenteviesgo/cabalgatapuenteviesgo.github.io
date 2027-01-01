interface Window {
  CABALGATA_MAP: {
    points: Array<{
      id: string;
      name: string;
      type: string;
      desc: string;
      lat: number;
      lon: number;
      xy: [number, number];
    }>;
    routes: Array<{
      id: string;
      name: string;
      color: string;
      path: [number, number][];
      stops: string[];
    }>;
  };
}
