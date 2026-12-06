export type FallbackMovie = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  runtime: number;
  genre_ids: number[];
  genres: { id: number; name: string }[];
  director: string;
  writer: string;
  cast: { id: number; name: string; character: string; profile_path: string | null }[];
};

const FALLBACK_CATALOG: FallbackMovie[] = [
  {
    id: 27205,
    title: "Inception",
    overview:
      "Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets, is offered a chance to regain his old life as payment for a task considered to be impossible: inception.",
    poster_path: "/posters/inception.svg",
    backdrop_path: null,
    release_date: "2010-07-15",
    vote_average: 8.4,
    vote_count: 36500,
    runtime: 148,
    genre_ids: [28, 878, 12],
    genres: [
      { id: 28, name: "Action" },
      { id: 878, name: "Science Fiction" },
      { id: 12, name: "Adventure" },
    ],
    director: "Christopher Nolan",
    writer: "Christopher Nolan",
    cast: [
      { id: 6193, name: "Leonardo DiCaprio", character: "Dom Cobb", profile_path: null },
      { id: 24045, name: "Joseph Gordon-Levitt", character: "Arthur", profile_path: null },
      { id: 27578, name: "Elliot Page", character: "Ariadne", profile_path: null },
      { id: 2524, name: "Tom Hardy", character: "Eames", profile_path: null },
    ],
  },
  {
    id: 157336,
    title: "Interstellar",
    overview:
      "The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.",
    poster_path: "/posters/interstellar.svg",
    backdrop_path: null,
    release_date: "2014-11-05",
    vote_average: 8.4,
    vote_count: 35400,
    runtime: 169,
    genre_ids: [12, 18, 878],
    genres: [
      { id: 12, name: "Adventure" },
      { id: 18, name: "Drama" },
      { id: 878, name: "Science Fiction" },
    ],
    director: "Christopher Nolan",
    writer: "Jonathan Nolan",
    cast: [
      { id: 10297, name: "Matthew McConaughey", character: "Cooper", profile_path: null },
      { id: 1813, name: "Anne Hathaway", character: "Brand", profile_path: null },
      { id: 83002, name: "Jessica Chastain", character: "Murph", profile_path: null },
    ],
  },
  {
    id: 329865,
    title: "Arrival",
    overview:
      "Taking place after alien crafts land around the world, an expert linguist is recruited by the military to determine whether they come in peace or are a threat.",
    poster_path: "/posters/arrival.svg",
    backdrop_path: null,
    release_date: "2016-11-10",
    vote_average: 7.6,
    vote_count: 17800,
    runtime: 116,
    genre_ids: [18, 878, 9648],
    genres: [
      { id: 18, name: "Drama" },
      { id: 878, name: "Science Fiction" },
      { id: 9648, name: "Mystery" },
    ],
    director: "Denis Villeneuve",
    writer: "Eric Heisserer",
    cast: [
      { id: 9273, name: "Amy Adams", character: "Louise Banks", profile_path: null },
      { id: 17604, name: "Jeremy Renner", character: "Ian Donnelly", profile_path: null },
      { id: 2178, name: "Forest Whitaker", character: "Colonel Weber", profile_path: null },
    ],
  },
  {
    id: 546554,
    title: "Knives Out",
    overview:
      "When renowned crime novelist Harlan Thrombey is found dead at his estate just after his 85th birthday, the inquisitive and debonair Detective Benoit Blanc is mysteriously enlisted to investigate.",
    poster_path: "/posters/knives-out.svg",
    backdrop_path: null,
    release_date: "2019-11-27",
    vote_average: 7.8,
    vote_count: 12400,
    runtime: 131,
    genre_ids: [35, 80, 9648],
    genres: [
      { id: 35, name: "Comedy" },
      { id: 80, name: "Crime" },
      { id: 9648, name: "Mystery" },
    ],
    director: "Rian Johnson",
    writer: "Rian Johnson",
    cast: [
      { id: 8784, name: "Daniel Craig", character: "Benoit Blanc", profile_path: null },
      { id: 224513, name: "Ana de Armas", character: "Marta Cabrera", profile_path: null },
      { id: 16828, name: "Chris Evans", character: "Ransom Drysdale", profile_path: null },
    ],
  },
  {
    id: 496243,
    title: "Parasite",
    overview:
      "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.",
    poster_path: "/posters/parasite.svg",
    backdrop_path: null,
    release_date: "2019-05-30",
    vote_average: 8.5,
    vote_count: 18300,
    runtime: 133,
    genre_ids: [35, 53, 18],
    genres: [
      { id: 35, name: "Comedy" },
      { id: 53, name: "Thriller" },
      { id: 18, name: "Drama" },
    ],
    director: "Bong Joon-ho",
    writer: "Bong Joon-ho",
    cast: [
      { id: 20738, name: "Song Kang-ho", character: "Ki-taek", profile_path: null },
      { id: 1256603, name: "Choi Woo-shik", character: "Ki-woo", profile_path: null },
      { id: 556435, name: "Park So-dam", character: "Ki-jung", profile_path: null },
    ],
  },
  {
    id: 20453,
    title: "3 Idiots",
    overview:
      "Two friends are searching for their long lost companion. They revisit their college days and recall the memories of their friend who inspired them to think differently.",
    poster_path: "/posters/3-idiots.svg",
    backdrop_path: null,
    release_date: "2009-12-23",
    vote_average: 8.0,
    vote_count: 2400,
    runtime: 170,
    genre_ids: [18, 35],
    genres: [
      { id: 18, name: "Drama" },
      { id: 35, name: "Comedy" },
    ],
    director: "Rajkumar Hirani",
    writer: "Abhijat Joshi",
    cast: [
      { id: 52763, name: "Aamir Khan", character: "Rancho", profile_path: null },
      { id: 85519, name: "R. Madhavan", character: "Farhan", profile_path: null },
      { id: 85884, name: "Sharman Joshi", character: "Raju", profile_path: null },
    ],
  },
  {
    id: 129,
    title: "Spirited Away",
    overview:
      "A young girl, Chihiro, becomes trapped in a strange new world of spirits. When her parents undergo a mysterious transformation, she must call upon the courage she never knew she had.",
    poster_path: "/posters/spirited-away.svg",
    backdrop_path: null,
    release_date: "2001-07-20",
    vote_average: 8.5,
    vote_count: 16500,
    runtime: 125,
    genre_ids: [16, 10751, 14],
    genres: [
      { id: 16, name: "Animation" },
      { id: 14, name: "Fantasy" },
    ],
    director: "Hayao Miyazaki",
    writer: "Hayao Miyazaki",
    cast: [
      { id: 19587, name: "Rumi Hiiragi", character: "Chihiro (voice)", profile_path: null },
      { id: 19588, name: "Miyu Irino", character: "Haku (voice)", profile_path: null },
    ],
  },
  {
    id: 324857,
    title: "Spider-Man: Into the Spider-Verse",
    overview:
      "Struggling to find his place in the world while juggling school and family, Brooklyn teenager Miles Morales is unexpectedly bitten by a radioactive spider and gains unfathomable powers.",
    poster_path: "/posters/spider-verse.svg",
    backdrop_path: null,
    release_date: "2018-12-06",
    vote_average: 8.4,
    vote_count: 15600,
    runtime: 117,
    genre_ids: [16, 28, 12, 878],
    genres: [
      { id: 16, name: "Animation" },
      { id: 28, name: "Action" },
      { id: 878, name: "Science Fiction" },
    ],
    director: "Bob Persichetti",
    writer: "Phil Lord",
    cast: [
      { id: 587506, name: "Shameik Moore", character: "Miles Morales", profile_path: null },
      { id: 2219, name: "Jake Johnson", character: "Peter B. Parker", profile_path: null },
    ],
  },
  {
    id: 155,
    title: "The Dark Knight",
    overview:
      "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations.",
    poster_path: "/posters/dark-knight.svg",
    backdrop_path: null,
    release_date: "2008-07-16",
    vote_average: 8.5,
    vote_count: 32800,
    runtime: 152,
    genre_ids: [18, 28, 80, 53],
    genres: [
      { id: 18, name: "Drama" },
      { id: 28, name: "Action" },
      { id: 80, name: "Crime" },
      { id: 53, name: "Thriller" },
    ],
    director: "Christopher Nolan",
    writer: "Jonathan Nolan",
    cast: [
      { id: 3894, name: "Christian Bale", character: "Bruce Wayne", profile_path: null },
      { id: 1810, name: "Heath Ledger", character: "Joker", profile_path: null },
    ],
  },
  {
    id: 116745,
    title: "The Secret Life of Walter Mitty",
    overview:
      "A timid magazine photo manager who lives life vicariously through daydreams embarks on a true-life adventure when a negative goes missing.",
    poster_path: "/posters/walter-mitty.svg",
    backdrop_path: null,
    release_date: "2013-12-18",
    vote_average: 7.2,
    vote_count: 7500,
    runtime: 114,
    genre_ids: [12, 35, 18],
    genres: [
      { id: 12, name: "Adventure" },
      { id: 35, name: "Comedy" },
      { id: 18, name: "Drama" },
    ],
    director: "Ben Stiller",
    writer: "Steve Conrad",
    cast: [
      { id: 7399, name: "Ben Stiller", character: "Walter Mitty", profile_path: null },
      { id: 41091, name: "Kristen Wiig", character: "Cheryl Melhoff", profile_path: null },
    ],
  },
];

export function resolveTmdbFallback<T>(endpoint: string): T | null {
  if (endpoint.startsWith("/movie/popular")) {
    return {
      page: 1,
      results: FALLBACK_CATALOG,
      total_pages: 1,
      total_results: FALLBACK_CATALOG.length,
    } as T;
  }

  if (endpoint.startsWith("/search/movie")) {
    const qMatch = endpoint.match(/[?&]query=([^&]+)/);
    const rawQuery = qMatch ? decodeURIComponent(qMatch[1]).toLowerCase().trim() : "";
    const terms = rawQuery.split(/\s+/).filter(Boolean);

    const results = FALLBACK_CATALOG.filter((m) => {
      const haystack = `${m.title} ${m.overview} ${m.director} ${m.genres
        .map((g) => g.name)
        .join(" ")}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });

    return {
      page: 1,
      results,
      total_pages: 1,
      total_results: results.length,
    } as T;
  }

  const creditsMatch = endpoint.match(/^\/movie\/(\d+)\/credits/);
  if (creditsMatch) {
    const id = Number(creditsMatch[1]);
    const movie = FALLBACK_CATALOG.find((m) => m.id === id);
    if (!movie) return { cast: [], crew: [] } as T;
    return {
      cast: movie.cast,
      crew: [
        { id: 1, name: movie.director, job: "Director", department: "Directing" },
        { id: 2, name: movie.writer, job: "Writer", department: "Writing" },
      ],
    } as T;
  }

  const detailMatch = endpoint.match(/^\/movie\/(\d+)(\?|$)/);
  if (detailMatch) {
    const id = Number(detailMatch[1]);
    const movie = FALLBACK_CATALOG.find((m) => m.id === id);
    if (movie) return movie as T;
  }

  return null;
}
