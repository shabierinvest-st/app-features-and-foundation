/** The laws behind the texts. `readAt` is the day someone read the text at the link. Read again before changing it. */
export type LegalSource = { reference: string; provision: string; url: string; readAt: string };

const sfs = (number: string) =>
  `https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/x_sfs-${number}/`;

export const GDPR: LegalSource = {
  reference: "GDPR, (EU) 2016/679 (texten i bilagan till prop. 2017/18:105)",
  provision: "Artikel 6, 7, 12–22, 28, 32–36, 44–46, 77 och 82",
  url: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/proposition/ny-dataskyddslag_h503105/html/",
  readAt: "2026-12-30",
};
export const DATA_ACT: LegalSource = {
  reference: "Dataskyddslagen, 2018:218",
  provision: "2 kap. 4 § och 3 kap. 10 §",
  url: sfs("2018-218"),
  readAt: "2026-12-24",
};
export const COOKIES: LegalSource = {
  reference: "Lagen om elektronisk kommunikation, 2022:482",
  provision: "9 kap. 28 §",
  url: sfs("2022-482"),
  readAt: "2026-12-24",
};
export const ECOMMERCE: LegalSource = {
  reference: "E-handelslagen, 2002:562",
  provision: "8 och 13 §§",
  url: sfs("2002-562"),
  readAt: "2026-12-24",
};
export const CONTRACTS: LegalSource = {
  reference: "Avtalslagen, 1915:218",
  provision: "36 §",
  url: sfs("1915-218"),
  readAt: "2026-12-24",
};
export const DISTANCE: LegalSource = {
  reference: "Distansavtalslagen, 2005:59",
  provision: "2 kap. 2, 2 a, 4 och 10–15 §§",
  url: sfs("2005-59"),
  readAt: "2026-12-31",
};
export const DISPUTES: LegalSource = {
  reference: "Lagen om alternativ tvistlösning i konsumentförhållanden, 2015:671",
  provision: "10 och 11 §§",
  url: sfs("2015-671"),
  readAt: "2026-12-24",
};
export const CO_DETERMINATION: LegalSource = {
  reference: "Medbestämmandelagen, 1976:580",
  provision: "11 §",
  url: sfs("1976-580"),
  readAt: "2026-12-24",
};
