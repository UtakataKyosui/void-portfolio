import { YearRecordView } from "@/components/portfolio/year-record-view";
import type { Props } from "./[year].server";

export default function YearPage(props: Props) {
  return <YearRecordView {...props} />;
}
