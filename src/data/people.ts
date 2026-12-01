// Historic lives for the Compare tab. Ages are completed years at the time of each event, worked out
// from birth and event dates; "≈" in the text marks events whose exact date is uncertain.
// Mixed on purpose: early peaks next to late bloomers, so comparing does not only mean falling behind.

export interface PersonMilestone {
  age: number;
  year: number;
  text: string;
}

export interface Person {
  id: string;
  name: string;
  /** Short name for chips and rows, when the last word of the name won't do. */
  short?: string;
  field: string;
  born: number;
  died: number;
  /** Age at death. */
  lifespan: number;
  /** "early" if the work they are known for came before 35, "late" if after 45. */
  path: "early" | "mid" | "late";
  milestones: PersonMilestone[];
}

export const PEOPLE: Person[] = [
  {
    id: "mozart", name: "Wolfgang Amadeus Mozart", field: "Composer", born: 1756, died: 1791, lifespan: 35, path: "early",
    milestones: [
      { age: 8, year: 1764, text: "Writes his first symphony" },
      { age: 30, year: 1786, text: "The Marriage of Figaro premieres" },
      { age: 31, year: 1787, text: "Don Giovanni premieres" },
      { age: 35, year: 1791, text: "Dies while writing the Requiem" },
    ],
  },
  {
    id: "austen", name: "Jane Austen", field: "Novelist", born: 1775, died: 1817, lifespan: 41, path: "mid",
    milestones: [
      { age: 35, year: 1811, text: "First novel published: Sense and Sensibility" },
      { age: 37, year: 1813, text: "Pride and Prejudice published" },
    ],
  },
  {
    id: "vangogh", name: "Vincent van Gogh", short: "Van Gogh", field: "Painter", born: 1853, died: 1890, lifespan: 37, path: "mid",
    milestones: [
      { age: 27, year: 1880, text: "Decides to become an artist, after failing as an art dealer and preacher" },
      { age: 35, year: 1888, text: "Paints the Sunflowers series in Arles" },
      { age: 36, year: 1889, text: "Paints The Starry Night" },
    ],
  },
  {
    id: "newton", name: "Isaac Newton", field: "Physicist", born: 1643, died: 1727, lifespan: 84, path: "early",
    milestones: [
      { age: 22, year: 1665, text: "Plague year at home: calculus, optics and gravity" },
      { age: 44, year: 1687, text: "Publishes the Principia" },
    ],
  },
  {
    id: "einstein", name: "Albert Einstein", field: "Physicist", born: 1879, died: 1955, lifespan: 76, path: "early",
    milestones: [
      { age: 23, year: 1902, text: "Starts as a clerk at the Swiss patent office" },
      { age: 26, year: 1905, text: "Miracle year: four papers, including special relativity" },
      { age: 36, year: 1915, text: "Completes general relativity" },
      { age: 43, year: 1922, text: "Receives the Nobel Prize in Physics" },
    ],
  },
  {
    id: "curie", name: "Marie Curie", field: "Physicist and chemist", born: 1867, died: 1934, lifespan: 66, path: "mid",
    milestones: [
      { age: 23, year: 1891, text: "Moves to Paris to study at the Sorbonne" },
      { age: 30, year: 1898, text: "Discovers polonium and radium" },
      { age: 36, year: 1903, text: "Nobel Prize in Physics" },
      { age: 44, year: 1911, text: "Nobel Prize in Chemistry, the first person to win two" },
    ],
  },
  {
    id: "beethoven", name: "Ludwig van Beethoven", field: "Composer", born: 1770, died: 1827, lifespan: 56, path: "mid",
    milestones: [
      { age: 29, year: 1800, text: "First symphony premieres" },
      { age: 31, year: 1802, text: "Writes of his growing deafness" },
      { age: 53, year: 1824, text: "Ninth Symphony premieres, composed while deaf" },
    ],
  },
  {
    id: "darwin", name: "Charles Darwin", field: "Naturalist", born: 1809, died: 1882, lifespan: 73, path: "late",
    milestones: [
      { age: 22, year: 1831, text: "Sails on HMS Beagle" },
      { age: 27, year: 1836, text: "Returns home after five years at sea" },
      { age: 50, year: 1859, text: "Publishes On the Origin of Species" },
    ],
  },
  {
    id: "jobs", name: "Steve Jobs", field: "Entrepreneur", born: 1955, died: 2011, lifespan: 56, path: "mid",
    milestones: [
      { age: 21, year: 1976, text: "Co-founds Apple" },
      { age: 30, year: 1985, text: "Forced out of Apple" },
      { age: 42, year: 1997, text: "Returns to Apple" },
      { age: 51, year: 2007, text: "Unveils the iPhone" },
    ],
  },
  {
    id: "morrison", name: "Toni Morrison", field: "Novelist", born: 1931, died: 2019, lifespan: 88, path: "late",
    milestones: [
      { age: 39, year: 1970, text: "First novel, The Bluest Eye, written while working as an editor and raising two sons" },
      { age: 56, year: 1987, text: "Beloved published" },
      { age: 62, year: 1993, text: "Nobel Prize in Literature" },
    ],
  },
  {
    id: "child", name: "Julia Child", field: "Chef", born: 1912, died: 2004, lifespan: 91, path: "late",
    milestones: [
      { age: 37, year: 1949, text: "Starts at Le Cordon Bleu in Paris" },
      { age: 49, year: 1961, text: "Mastering the Art of French Cooking published" },
      { age: 50, year: 1963, text: "The French Chef debuts on television" },
    ],
  },
  {
    id: "kroc", name: "Ray Kroc", field: "Entrepreneur", born: 1902, died: 1984, lifespan: 81, path: "late",
    milestones: [
      { age: 52, year: 1955, text: "Opens his first McDonald's franchise, while selling milkshake mixers" },
      { age: 58, year: 1961, text: "Buys out the McDonald brothers" },
    ],
  },
  {
    id: "sanders", name: "Harland Sanders", field: "Entrepreneur", born: 1890, died: 1980, lifespan: 90, path: "late",
    milestones: [
      { age: 40, year: 1930, text: "≈ Starts serving chicken at his roadside service station" },
      { age: 62, year: 1952, text: "Sells the first Kentucky Fried Chicken franchise" },
      { age: 73, year: 1964, text: "Sells the company" },
    ],
  },
  {
    id: "wilder", name: "Laura Ingalls Wilder", field: "Writer", born: 1867, died: 1957, lifespan: 90, path: "late",
    milestones: [{ age: 65, year: 1932, text: "First book, Little House in the Big Woods, published" }],
  },
  {
    id: "hokusai", name: "Katsushika Hokusai", field: "Artist", born: 1760, died: 1849, lifespan: 88, path: "late",
    milestones: [{ age: 70, year: 1831, text: "≈ The Great Wave off Kanagawa" }],
  },
  {
    id: "mandela", name: "Nelson Mandela", field: "Statesman", born: 1918, died: 2013, lifespan: 95, path: "late",
    milestones: [
      { age: 44, year: 1962, text: "Arrested; spends the next 27 years in prison" },
      { age: 71, year: 1990, text: "Released from prison" },
      { age: 75, year: 1994, text: "Elected President of South Africa" },
    ],
  },
  {
    id: "moses", name: "Grandma Moses", field: "Painter", born: 1860, died: 1961, lifespan: 101, path: "late",
    milestones: [
      { age: 78, year: 1938, text: "Starts painting seriously, when arthritis ends her embroidery" },
      { age: 80, year: 1940, text: "First solo exhibition, in New York" },
    ],
  },
];

export const DEFAULT_PEOPLE = ["mozart", "einstein", "curie", "darwin", "child", "moses"];
