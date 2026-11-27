// ReadingForm tests with React Testing Library
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import ReadingForm from "../src/components/ReadingForm";

// Mock the api module so tests don't hit a real server
vi.mock("../src/api", () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
  },
}));

import api from "../src/api";

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

describe("ReadingForm", () => {
  const mockOnSaved = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders all fields", () => {
    render(<ReadingForm initial={null} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/value/i)).toBeInTheDocument();
  });

  it("shows an error when value is empty", async () => {
    render(<ReadingForm initial={null} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    fireEvent.submit(screen.getByRole("form", { name: /reading form/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please enter a glucose value."
    );
  });

  it("shows an error when value is out of range", async () => {
    render(<ReadingForm initial={null} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    await userEvent.clear(screen.getByLabelText(/value/i));
    await userEvent.type(screen.getByLabelText(/value/i), "30");
    fireEvent.submit(screen.getByRole("form", { name: /reading form/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Value must be between 40 and 600 mg/dl."
    );
  });

  it("calls api.post and onSaved on valid submission", async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1, date: todayLocal(), slot: "After lunch", value: 110 } });

    render(<ReadingForm initial={null} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    await userEvent.clear(screen.getByLabelText(/value/i));
    await userEvent.type(screen.getByLabelText(/value/i), "110");
    fireEvent.submit(screen.getByRole("form", { name: /reading form/i }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/readings", expect.objectContaining({ value: 110 })));
    await waitFor(() => expect(mockOnSaved).toHaveBeenCalled());
  });

  it("shows server error message when api.post fails", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { error: "You can add only 4 readings per day." } } });

    render(<ReadingForm initial={null} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    await userEvent.clear(screen.getByLabelText(/value/i));
    await userEvent.type(screen.getByLabelText(/value/i), "120");
    fireEvent.submit(screen.getByRole("form", { name: /reading form/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You can add only 4 readings per day."
    );
  });

  it("renders in edit mode with prefilled values", () => {
    const reading = { id: 5, date: "2026-11-01", slot: "After breakfast", value: 145 };
    render(<ReadingForm initial={reading} onSaved={mockOnSaved} onCancel={mockOnCancel} />);
    expect(screen.getByDisplayValue("145")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2026-11-01")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
  });
});
