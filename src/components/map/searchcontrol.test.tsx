import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MapContainer } from "react-leaflet";

const { searchMock } = vi.hoisted(() => ({ searchMock: vi.fn() }));
vi.mock("../../utils/geocode", () => ({ searchAddresses: searchMock }));

const { SearchControl } = await import("./searchcontrol");

describe("SearchControl", () => {
  const mockOnLocationSelect = vi.fn();
  const testOrigin = "SG";

  it("renders without crashing inside MapContainer", () => {
    const { container } = render(
      <MapContainer center={[1.3521, 103.8198]} zoom={13}>
        <SearchControl
          onLocationSelect={mockOnLocationSelect}
          origin={testOrigin}
        />
      </MapContainer>
    );
    expect(container).toBeInTheDocument();
  });

  it("accepts origin parameter", () => {
    const { container } = render(
      <MapContainer center={[1.3521, 103.8198]} zoom={13}>
        <SearchControl onLocationSelect={mockOnLocationSelect} origin="MY" />
      </MapContainer>
    );
    expect(container).toBeInTheDocument();
  });

  it("accepts onLocationSelect callback", () => {
    const customCallback = vi.fn();
    const { container } = render(
      <MapContainer center={[1.3521, 103.8198]} zoom={13}>
        <SearchControl onLocationSelect={customCallback} origin={testOrigin} />
      </MapContainer>
    );
    expect(container).toBeInTheDocument();
  });

  it("stops the spinner when a search in progress is cleared", async () => {
    vi.useFakeTimers();
    searchMock.mockImplementation(
      (_q: string, _o: string, _n: number, signal: AbortSignal) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError"))
          )
        )
    );
    render(
      <MapContainer center={[1.3521, 103.8198]} zoom={13}>
        <SearchControl onLocationSelect={vi.fn()} origin={testOrigin} />
      </MapContainer>
    );
    const input = screen.getByPlaceholderText("Search address…");

    fireEvent.change(input, { target: { value: "Blk 1" } });
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.getAllByRole("status").length).toBeGreaterThan(0);

    fireEvent.change(input, { target: { value: "" } });
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
