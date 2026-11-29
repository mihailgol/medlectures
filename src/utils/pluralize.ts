/**
 * Russian pluralization helper for numbers and nouns.
 * @param count Number to pluralize
 * @param one Form for 1 (e.g. 'лекция', 'предмет', 'раздел')
 * @param two Form for 2-4 (e.g. 'лекции', 'предмета', 'раздела')
 * @param five Form for 5-0 (e.g. 'лекций', 'предметов', 'разделов')
 * @param includeCount If true, prepends count to the string: "5 лекций"
 */
export function pluralize(
  count: number,
  one: string,
  two: string,
  five: string,
  includeCount: boolean = true
): string {
  const abs = Math.abs(count);
  const mod100 = abs % 100;
  const mod10 = abs % 10;

  let word: string;
  if (mod100 >= 11 && mod100 <= 19) {
    word = five;
  } else if (mod10 === 1) {
    word = one;
  } else if (mod10 >= 2 && mod10 <= 4) {
    word = two;
  } else {
    word = five;
  }

  return includeCount ? `${count} ${word}` : word;
}

export default pluralize;
