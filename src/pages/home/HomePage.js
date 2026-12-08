import React from "react";
import { Header } from "./header/Header";
import { MyRequests } from "./MyRequests/MyRequests";
import "./HomePage.css";

export const HomePage = () => {
  return (
    <div className="home-page">
      <Header />
      <MyRequests />
      <footer className="home-footer">©2024 Copyright</footer>
    </div>
  );
};
