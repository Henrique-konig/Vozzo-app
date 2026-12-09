import { NOT_FOUND, Oops } from "@/components/oops";

/** Inside the app shell: the side and bottom navigation stay. */
export default function NotFound() {
  return <Oops {...NOT_FOUND} />;
}
