import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Badge,
  Button,
  ErrorBoundary,
  Input,
  Modal,
  Select,
  Skeleton,
  Spinner,
  Table,
  ToastProvider,
  useToast,
} from "./index";

function ModalHarness() {
  const [open, setOpen] = useState(true);
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Confirm action">
      <p>Are you sure?</p>
    </Modal>
  );
}

function ToastHarness() {
  const { pushToast } = useToast();
  return (
    <Button
      onClick={() =>
        pushToast({
          title: "Saved",
          description: "Changes persisted",
          variant: "success",
        })
      }
    >
      Trigger toast
    </Button>
  );
}

function ThrowOnRender(): React.ReactNode {
  throw new Error("Boom");
}

describe("UI component kit", () => {
  it("renders Button states and fires click", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <Button onClick={onClick}>Save</Button>
        <Button loading>Loading</Button>
      </>,
    );

    const saveBtn = screen.getByRole("button", { name: "Save" });
    await user.click(saveBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole("button", { name: /Loading/i });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
  });

  it("associates Input label and exposes error alert", () => {
    render(<Input label="Email" error="Email is required" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Email is required");
  });

  it("toggles password visibility via Show/Hide password button", async () => {
    const user = userEvent.setup();
    render(<Input label="Password" type="password" defaultValue="secret123" />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("renders Select options and handles selection", async () => {
    const user = userEvent.setup();
    render(
      <Select
        label="Role"
        defaultValue="customer"
        options={[
          { value: "customer", label: "Customer" },
          { value: "organizer", label: "Organizer" },
        ]}
      />,
    );
    const select = screen.getByLabelText("Role");
    await user.selectOptions(select, "organizer");
    expect(select).toHaveValue("organizer");
  });

  it("closes Modal on Escape key", async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("pushes and dismisses Toast notifications", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Trigger toast" }));
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    await user.click(
      screen.getByRole("button", { name: "Dismiss notification" }),
    );
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
  });

  it("renders Table rows and empty state", () => {
    const columns = [
      { key: "name", header: "Name", cell: (r: { name: string }) => r.name },
    ];
    const { rerender } = render(
      <Table
        columns={columns}
        data={[]}
        keyExtractor={(r) => r.name}
        emptyMessage="Nothing here"
      />,
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();

    rerender(
      <Table
        columns={columns}
        data={[{ name: "VIP Seat" }]}
        keyExtractor={(r) => r.name}
      />,
    );
    expect(screen.getByText("VIP Seat")).toBeInTheDocument();
  });

  it("renders Badge, Spinner, Skeleton, and ErrorBoundary fallback", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    render(
      <>
        <Badge variant="seat-available">Available</Badge>
        <Spinner label="Loading seats" />
        <Skeleton label="Loading card" />
        <ErrorBoundary>
          <ThrowOnRender />
        </ErrorBoundary>
      </>,
    );

    expect(screen.getByText("Available")).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Loading seats" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Loading card" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Boom");

    consoleError.mockRestore();
  });
});
