import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Activity } from "../api/activity.api";
import { formatDateTime, formatTime } from "../utils/date";
import { interviewName } from "../utils/interviewName";
import Table, { Cell, Row } from "./ui/Table";
import { itemLink } from "./ui/styles";

const LANGUAGE_TYPES = ["CARDS_REVIEWED", "QUIZ_COMPLETED", "CONVERSATION"];

// Back to the finished item: its step in the group, or the course's own page.
const placeLink = (place: Activity["place"]) => {
  if (!place) return "/courses";
  const course = `/courses/${place.courseId}`;
  if (place.itemType === "learn" || place.itemType === "practice") return course;
  const step = place.itemType === "problem" ? "practice" : place.itemType;
  return `${course}/groups/${place.moduleId}?step=${step}`;
};

// The kind of thing it was, said the same way on every row.
const describe = ({ type, detail, place }: Activity) =>
  LANGUAGE_TYPES.includes(type)
    ? {
        title: detail?.title ?? "Language practice",
        kind: "Language",
        to: "/courses",
      }
    : type === "PROBLEM_SOLVED"
    ? {
        title: `Solved: ${detail?.title ?? "coding problem"}`,
        kind: "Coding",
        to: detail?.problemId?.startsWith("react:")
          ? `/frontend/${detail.problemId.slice(6)}`
          : detail?.problemId
            ? `/coding/${detail.problemId}`
            : "/mocks/coding",
      }
    : type === "ITEM_COMPLETED"
    ? {
        title: `Finished: ${detail?.title ?? "course item"}`,
        kind: detail?.courseName ? `Course, ${detail.courseName}` : "Course",
        to: placeLink(place),
      }
    : {
        title: interviewName(detail?.roleCategory ?? "general"),
        kind: detail?.difficulty ? `Mock, ${detail.difficulty}` : "Mock",
        to: "/mocks/reports",
      };

export default function ActivityList({
  title,
  items,
  withDate,
  empty,
  footer,
}: {
  title: string;
  items: Activity[];
  withDate?: boolean;
  empty?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Table
      title={title}
      empty={empty}
      footer={footer}
      columns={[
        { label: "Activity", className: "w-[45%]" },
        "When",
        "Type",
        "Score",
      ]}
    >
      {items.map((item) => {
        const { title: name, kind, to } = describe(item);

        return (
          <Row key={item.id} pressable>
            <Cell kind="main">
              <Link
                to={to}
                className={`inline-flex items-center [overflow-wrap:anywhere] font-medium focus-visible:!-outline-offset-2 max-sm:after:absolute max-sm:after:inset-0 sm:[@media(pointer:coarse)]:min-h-11 ${itemLink}`}
              >
                {name}
              </Link>
            </Cell>
            <Cell kind="detail" className="tabular-nums">
              {(withDate ? formatDateTime : formatTime)(item.createdAt)}
            </Cell>
            <Cell>{kind}</Cell>
            <Cell className="tabular-nums">
              {item.detail?.score !== undefined
                ? `${item.detail.score} / 100`
                : item.place?.score !== undefined &&
                  `${item.place.score} of ${item.place.total}`}
            </Cell>
          </Row>
        );
      })}
    </Table>
  );
}
