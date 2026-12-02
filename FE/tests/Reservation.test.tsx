import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Reservation from "../src/pages/Reservation/Reservation";
import { useCurrentUser } from "../src/hooks/userHooks";
import {
  useCreateReservation,
  useDeleteReservation,
  useMyReservations,
} from "../src/hooks/reservationHooks";
import { useCharger, useChargers } from "../src/hooks/chargerHooks";


vi.mock("../src/hooks/userHooks", () => ({ useCurrentUser: vi.fn() }));
vi.mock("../src/hooks/reservationHooks", () => ({
  useCreateReservation: vi.fn(),
  useDeleteReservation: vi.fn(),
  useMyReservations: vi.fn(),
}));
vi.mock("../src/hooks/chargerHooks", () => ({
  useCharger: vi.fn(),
  useChargers: vi.fn(),
}));

vi.mock("../src/components/Calendar/ChargerCalendar", () => ({
  ChargerCalendar: () => <div data-testid="calendar" />,
}));

const createMutate = vi.fn();
const deleteMutate = vi.fn();

const CHARGERS = [
  { id: "c1", name: "Charger 1", location: "Londyn, Północ" },
  { id: "c2", name: "Charger 2", location: "Londyn, Południe" },
];

function mockDefaults() {
  vi.mocked(useCurrentUser).mockReturnValue({
    data: { id: "u1", username: "jan" },
    isPending: false,
  } as never);

  vi.mocked(useChargers).mockReturnValue({
    data: CHARGERS,
    isPending: false,
    isError: false,
  } as never);

  vi.mocked(useCharger).mockImplementation(
    (id?: string | null) =>
      ({
        data: id ? { id, reservations: [] } : undefined,
        isPending: false,
        isError: false,
        isPlaceholderData: false,
      }) as never,
  );

  vi.mocked(useMyReservations).mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    error: null,
  } as never);

  vi.mocked(useCreateReservation).mockReturnValue({
    mutate: createMutate,
    reset: vi.fn(),
    isPending: false,
    isError: false,
    error: null,
  } as never);

  vi.mocked(useDeleteReservation).mockReturnValue({
    mutate: deleteMutate,
    isPending: false,
    variables: undefined,
  } as never);
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/reservation"]}>
      <Routes>
        <Route path="/reservation" element={<Reservation />} />
        <Route path="/login" element={<p>Strona logowania</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Reservation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-02T10:00:00Z"));
    mockDefaults();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("bez zalogowanego usera pokazuje przycisk logowania i przekierowuje", async () => {
    vi.mocked(useCurrentUser).mockReturnValue({
      data: undefined,
      isPending: false,
    } as never);

    renderPage();
    await userEvent.click(
      screen.getByRole("button", { name: "Przejdź do logowania" }),
    );

    expect(screen.getByText("Strona logowania")).toBeInTheDocument();
  });

  it("pokazuje ładowanie, gdy rezerwacje się pobierają", () => {
    vi.mocked(useMyReservations).mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      error: null,
    } as never);

    renderPage();

    expect(screen.getByText("Ładowanie rezerwacji…")).toBeInTheDocument();
  });

  it("pokazuje błąd pobierania rezerwacji", () => {
    vi.mocked(useMyReservations).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error("Serwer nie odpowiada"),
    } as never);

    renderPage();

    expect(screen.getByText(/Serwer nie odpowiada/)).toBeInTheDocument();
  });

  it("wyświetla moje rezerwacje w czasie UK i pozwala je anulować", async () => {
    vi.mocked(useMyReservations).mockReturnValue({
      data: [
        {
          id: "r1",
          chargerId: "c1",
          charger: { name: "Charger 1" },
          start: "2026-12-03T10:00:00Z",
          end: "2026-12-03T12:00:00Z",
        },
      ],
      isPending: false,
      isError: false,
      error: null,
    } as never);

    renderPage();

    expect(screen.getByText("03.12.2026 10:00 - 12:00")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Anuluj" }));
    expect(deleteMutate).toHaveBeenCalledWith("r1");
  });

  it("formularz terminu pojawia się dopiero po wybraniu ładowarki", async () => {
    renderPage();
    expect(screen.queryByText("2. Wybierz termin")).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole("combobox"), "c1");

    expect(screen.getByText("2. Wybierz termin")).toBeInTheDocument();
    expect(screen.getByTestId("calendar")).toBeInTheDocument();
  });

  it("nie wysyła rezerwacji bez dat i pokazuje komunikat", async () => {
    renderPage();
    await userEvent.selectOptions(screen.getByRole("combobox"), "c1");
    await userEvent.click(
      screen.getByRole("button", { name: "Dodaj rezerwację" }),
    );

    expect(
      screen.getByText(
        "Wybierz ładowarkę oraz datę i godzinę początku oraz końca.",
      ),
    ).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("wysyła rezerwację z czasem UK przeliczonym na ISO (UTC)", async () => {
    const { container } = renderPage();
    await userEvent.selectOptions(screen.getByRole("combobox"), "c1");

    const [startDate, endDate] =
      container.querySelectorAll('input[type="date"]');
    fireEvent.change(startDate, { target: { value: "2026-12-03" } });
    fireEvent.change(endDate, { target: { value: "2026-12-03" } });

    const selects = screen.getAllByRole("combobox");
    await userEvent.selectOptions(selects[1], "10:00");
    await userEvent.selectOptions(selects[2], "12:00");

    await userEvent.click(
      screen.getByRole("button", { name: "Dodaj rezerwację" }),
    );

    expect(createMutate).toHaveBeenCalledWith(
      {
        chargerId: "c1",
        start: "2026-12-03T10:00:00.000Z",
        end: "2026-12-03T12:00:00.000Z",
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it("godzina końca nie pozwala wybrać czasu przed początkiem", async () => {
    const { container } = renderPage();
    await userEvent.selectOptions(screen.getByRole("combobox"), "c1");

    const [startDate] = container.querySelectorAll('input[type="date"]');
    fireEvent.change(startDate, { target: { value: "2026-12-03" } });

    const selects = screen.getAllByRole("combobox");
    await userEvent.selectOptions(selects[1], "10:00");

    const endOptions = Array.from(
      (selects[2] as HTMLSelectElement).options,
    ).map((o) => o.value);
    expect(endOptions).not.toContain("10:00");
    expect(endOptions).toContain("10:30");
  });
});
