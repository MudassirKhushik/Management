-- What a visitor may add to an inquiry. Free text: "March 2027" is a useful answer.
ALTER TABLE "Inquiry" ADD COLUMN "travelDate" TEXT;
ALTER TABLE "Inquiry" ADD COLUMN "budget" TEXT;
