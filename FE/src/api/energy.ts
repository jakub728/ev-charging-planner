import { api } from "./api";

export type EnergyPoint = {
  name: string;
  y: number;
};

export type DayEnergyMix = {
  label: string;
  from: string;
  to: string;
  energyMix: EnergyPoint[];
  cleanEnergyMix: EnergyPoint[];
};

export type EnergyMixResponse = {
  days: DayEnergyMix[];
};

export type BestChargingWindowResponse = {
  startTime: string;
  endTime: string;
  cleanEnergyPerc: number;
};

export async function getEnergyMix(): Promise<EnergyMixResponse> {
  const { data } = await api.get<EnergyMixResponse>("/energy/mix");
  return data;
}

export async function getBestChargingWindow(
  hour: number,
): Promise<BestChargingWindowResponse> {
  const { data } = await api.get<BestChargingWindowResponse>(
    `/energy/window/${hour}`,
  );
  return data;
}
