import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";

// react-router v7 needs these in the jsdom test environment.
if (!global.TextEncoder) global.TextEncoder = TextEncoder;
if (!global.TextDecoder) global.TextDecoder = TextDecoder;
