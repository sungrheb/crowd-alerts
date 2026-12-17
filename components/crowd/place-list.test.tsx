import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { PlaceList, type PlaceRow } from "./place-list";

const places: PlaceRow[] = [
  { areaCd: "POI014", areaNm: "강남역", category: "발달상권", level: "busy", label: "혼잡", ratioText: "평소 최대의 82%" },
  { areaCd: "POI001", areaNm: "명동 관광특구", category: "관광특구", level: "unknown", label: "데이터 수집 중", ratioText: null },
];

test("장소마다 이름과 상태가 보이고 상세로 연결된다", () => {
  render(<PlaceList places={places} />);
  expect(screen.getByRole("link", { name: /강남역/ })).toHaveAttribute("href", "/places/POI014");
  expect(screen.getByText("혼잡")).toBeInTheDocument();
  expect(screen.getByText("데이터 수집 중")).toBeInTheDocument();
});

test("이름으로 검색하면 맞는 장소만 남는다", async () => {
  render(<PlaceList places={places} />);
  await userEvent.type(screen.getByRole("searchbox", { name: "장소 이름 검색" }), "명동");
  expect(screen.queryByRole("link", { name: /강남역/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /명동/ })).toBeInTheDocument();
});

test("검색 결과가 없으면 빈 상태를 보여 준다", async () => {
  render(<PlaceList places={places} />);
  await userEvent.type(screen.getByRole("searchbox", { name: "장소 이름 검색" }), "없는곳");
  expect(screen.getByText("찾는 장소가 없어요.")).toBeInTheDocument();
});
