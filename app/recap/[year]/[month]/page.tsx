import Album from "../../album";
import { notFound } from "next/navigation";
import { months } from "../../data";

export default async function Month({params}: {params: Promise<{ year:string; month:string }>}) {
  const {year, month} = await params;
  const name = months[Number(month)-1];
  if (!name || !/^\d{4}$/.test(year)) notFound();
  return <>
    <title>{name + " " + year}</title>
    <Album year={Number(year)} month={Number(month)} />
  </>;
}
