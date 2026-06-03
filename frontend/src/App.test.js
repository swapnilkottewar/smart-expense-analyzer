import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./components/Dashboard", () => {
  return function MockDashboard() {
    return <section>Portfolio view</section>;
  };
});

test("renders finance dashboard shell", () => {
  localStorage.setItem("user", JSON.stringify({ id: 1, username: "john" }));

  render(<App />);

  expect(screen.getByText(/expense analyzer/i)).toBeInTheDocument();
  expect(screen.getAllByText(/dashboard/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/portfolio view/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/open menu/i)).toBeInTheDocument();
  expect(screen.queryByText(/logout/i)).not.toBeInTheDocument();

  localStorage.clear();
});
