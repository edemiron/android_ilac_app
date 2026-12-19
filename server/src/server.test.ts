import request from "supertest";
import app from "./server";

jest.mock("./services/composio.service", () => ({
    __esModule: true,
    default: {
        sendEmailReminder: jest.fn(),
        sendSlackReminder: jest.fn(),
        createCalendarEvent: jest.fn(),
        sendWhatsAppReminder: jest.fn(),
    },
}));

describe("health endpoint", () => {
    it("reports service availability without exposing credentials", async () => {
        const previousKey = process.env.COMPOSIO_API_KEY;
        const testKey = "server-health-test-secret";
        process.env.COMPOSIO_API_KEY = testKey;

        try {
            const response = await request(app).get("/health").expect(200);

            expect(response.body).toEqual({
                status: "OK",
                service: "Ilac Hatirlatici API",
                composio: "Connected",
            });
            expect(JSON.stringify(response.body)).not.toContain(testKey);
        } finally {
            if (previousKey === undefined) {
                delete process.env.COMPOSIO_API_KEY;
            } else {
                process.env.COMPOSIO_API_KEY = previousKey;
            }
        }
    });
});
