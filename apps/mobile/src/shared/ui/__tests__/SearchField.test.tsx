import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { TextInput } from "react-native";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { SearchField } from "../molecules/SearchField";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const LABEL = "Studio suchen";
const CLEAR = "Suche leeren";

type HarnessProps = {
  readonly initial?: string;
  readonly onChange?: (text: string) => void;
  readonly editable?: boolean;
  readonly maxLength?: number;
};

function Harness({ initial = "", onChange, editable, maxLength }: HarnessProps) {
  const [value, setValue] = useState(initial);
  return (
    <SearchField
      label={LABEL}
      clearLabel={CLEAR}
      placeholder="Name oder Ort"
      value={value}
      editable={editable}
      maxLength={maxLength}
      onChangeText={(text) => {
        onChange?.(text);
        setValue(text);
      }}
    />
  );
}

// React Native's Jest setup mocks TextInput with instance methods on its prototype.
const focusSpy = () =>
  jest.spyOn(
    TextInput.prototype as unknown as { focus: () => void },
    "focus",
  );

describe("SearchField", () => {
  afterEach(() => jest.restoreAllMocks());

  it("AC-4 shows the label as text above the input and reports typing", async () => {
    const onChange = jest.fn();
    await render(<Harness onChange={onChange} />);

    expect(screen.getByText(LABEL)).toBeTruthy();
    expect(screen.getByPlaceholderText("Name oder Ort")).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(LABEL), "Fitness");

    expect(onChange).toHaveBeenCalledWith("Fitness");
    expect(screen.getByLabelText(LABEL).props.value).toBe("Fitness");
  });

  it("AC-5 shows no clear button while the value is empty", async () => {
    await render(<Harness />);

    expect(screen.queryByLabelText(CLEAR)).toBeNull();
  });

  it("AC-5 clears the value and keeps the input focused", async () => {
    const focus = focusSpy();
    const onChange = jest.fn();
    await render(<Harness initial="Fit" onChange={onChange} />);

    await fireEvent.press(screen.getByLabelText(CLEAR));

    expect(onChange).toHaveBeenCalledWith("");
    expect(focus).toHaveBeenCalled();
    expect(screen.queryByLabelText(CLEAR)).toBeNull();
  });

  it("AC-6 blocks typing and looks disabled when not editable", async () => {
    const onChange = jest.fn();
    await render(<Harness initial="Fit" onChange={onChange} editable={false} />);

    const input = screen.getByLabelText(LABEL);
    await fireEvent.changeText(input, "Fitness");

    expect(onChange).not.toHaveBeenCalled();
    expect(input.props.editable).toBe(false);
    expect(styleOf(input.parent ?? input).opacity).toBe(0.5);
  });

  it("AC-6 passes maxLength to the input", async () => {
    await render(<Harness maxLength={60} />);

    expect(screen.getByLabelText(LABEL).props.maxLength).toBe(60);
  });
});
