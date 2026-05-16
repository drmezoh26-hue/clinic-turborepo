import { protectedProcedure } from "../index";

export const privateRouter = {
	data: protectedProcedure
		.route({
			description: "Test retrieving private data for authenticated users",
			method: "GET"
		})
		.handler(({ context }) => ({
			message: "This is private",
			user: context?.user
		}))
};
