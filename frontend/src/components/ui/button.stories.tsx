import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./button";
const meta = {
  title: "UI/Button",
  component: Button,
  args: { children: "Tiếp tục" },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = {};
export const Outline: Story = { args: { variant: "outline" } };
export const Ghost: Story = { args: { variant: "ghost" } };
export const Small: Story = { args: { size: "sm" } };
export const Disabled: Story = { args: { disabled: true } };
